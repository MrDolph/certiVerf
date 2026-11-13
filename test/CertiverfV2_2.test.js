const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('CertiVerf V2.2 governance and privacy', function () {
  let authority, school, rotated, outsider, registry, cert;
  const digest = (s) => ethers.keccak256(ethers.toUtf8Bytes(s));
  const ZERO = ethers.ZeroHash;
  beforeEach(async function () {
    [authority, school, rotated, outsider] = await ethers.getSigners();
    registry = await (await ethers.getContractFactory('InstitutionRegistryV2_2')).deploy(authority.address);
    await registry.waitForDeployment();
    cert = await (await ethers.getContractFactory('CertificateRegistryV2_2')).deploy(await registry.getAddress());
    await cert.waitForDeployment();
    await registry.connect(school).requestRegistration('Research University', 'RU', '');
    await registry.approveRegistration(school.address);
  });
  async function issue(wallet = school, logical = 'credential-1', predecessor = ZERO) {
    const args = [digest(logical), digest('salted identity'), digest('canonical encrypted metadata'), digest('PDF SHA256 bytes'), predecessor];
    const id = await cert.connect(wallet).issueCertificate.staticCall(...args);
    await cert.connect(wallet).issueCertificate(...args);
    return id;
  }
  it('issues privacy commitments without plaintext personal data', async () => {
    const id = await issue();
    const [record, valid, status] = await cert.verifyCertificate(id);
    expect(valid).to.equal(true);
    expect(status).to.equal(0n);
    expect(record.metadataCommitment).to.equal(digest('canonical encrypted metadata'));
    expect(record.institutionId).to.equal(1n);
  });
  it('blocks authority self-registration and approval', async () => {
    await expect(registry.requestRegistration('NUC', 'NUC', '')).to.be.revertedWith('authority cannot register');
    await expect(registry.approveRegistration(authority.address)).to.be.revertedWith('authority cannot be institution');
  });
  it('emits rejection event and deletes request', async () => {
    await registry.connect(outsider).requestRegistration('Other', 'OTH', '');
    await expect(registry.rejectRegistration(outsider.address)).to.emit(registry, 'RegistrationRejected').withArgs(outsider.address);
    expect((await registry.requests(outsider.address)).exists).to.equal(false);
  });
  it('suspends issuance but preserves prior verification', async () => {
    const id = await issue();
    await registry.setSuspended(1, true);
    await expect(issue(school, 'other')).to.be.revertedWith('inactive institution');
    expect((await cert.verifyCertificate(id))[1]).to.equal(true);
  });
  it('allows suspended issuer to revoke with committed reason', async () => {
    const id = await issue();
    await registry.setSuspended(1, true);
    await cert.connect(school).revokeCertificate(id, digest('confidential reason'));
    const [record, valid, status] = await cert.verifyCertificate(id);
    expect(valid).to.equal(false);
    expect(status).to.equal(1n);
    expect(record.revocationReasonCommitment).to.equal(digest('confidential reason'));
  });
  it('requires nonzero revocation reason commitment', async () => {
    const id = await issue();
    await expect(cert.connect(school).revokeCertificate(id, ZERO)).to.be.revertedWith('reason required');
  });
  it('requires revocation before replacement', async () => {
    const id = await issue();
    await expect(issue(school, 'credential-1', id)).to.be.revertedWith('revoke before replacement');
    await cert.connect(school).revokeCertificate(id, digest('correction'));
    const next = await issue(school, 'credential-1', id);
    expect((await cert.verifyCertificate(next))[1]).to.equal(true);
    expect((await cert.verifyCertificate(id))[2]).to.equal(1n);
  });
  it('rotates wallets while keeping stable institution ID', async () => {
    const id = await issue();
    await registry.rotateInstitutionKey(1, rotated.address);
    await expect(issue(school, 'new')).to.be.revertedWith('inactive institution');
    const second = await issue(rotated, 'new');
    expect((await cert.verifyCertificate(id))[1]).to.equal(true);
    expect((await cert.verifyCertificate(second))[0].institutionId).to.equal(1n);
  });
  it('prevents authority wallet rotation into institution', async () => {
    await expect(registry.rotateInstitutionKey(1, authority.address)).to.be.revertedWith('authority cannot be institution');
  });
  it('flags revoked institution certificates', async () => {
    const id = await issue();
    await registry.revokeInstitution(1);
    expect((await cert.verifyCertificate(id))[2]).to.equal(3n);
    expect((await cert.verifyCertificate(id))[1]).to.equal(false);
  });
  it('does not permit unknown certificate verification', async () => {
    await expect(cert.verifyCertificate(digest('missing'))).to.be.revertedWith('not found');
  });
  it('prevents an institution wallet from becoming the authority', async () => {
    await expect(registry.transferOwnership(school.address)).to.be.revertedWith('authority wallet in use');
  });
});
