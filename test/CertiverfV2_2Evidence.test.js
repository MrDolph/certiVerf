const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('V2.2 authority lifecycle and commitment boundary evidence', function () {
  let owner, school, nominee, outsider, registry;
  beforeEach(async function () {
    [owner, school, nominee, outsider] = await ethers.getSigners();
    registry = await (await ethers.getContractFactory('InstitutionRegistryV2_2')).deploy(owner.address);
    await registry.waitForDeployment();
    await registry.connect(school).requestRegistration('Synthetic School', 'SYN', '');
    await registry.approveRegistration(school.address);
  });
  it('keeps the incumbent in control until the nominee accepts', async function () {
    await expect(registry.transferOwnership(nominee.address)).to.emit(registry, 'OwnershipTransferStarted').withArgs(owner.address, nominee.address);
    expect(await registry.owner()).to.equal(owner.address);
    expect(await registry.pendingOwner()).to.equal(nominee.address);
    await expect(registry.connect(nominee).setSuspended(1, true)).to.be.revertedWith('not authority');
    await registry.setSuspended(1, true);
    await expect(registry.connect(nominee).acceptOwnership()).to.emit(registry, 'OwnershipTransferred').withArgs(owner.address, nominee.address);
    expect(await registry.owner()).to.equal(nominee.address);
    expect(await registry.pendingOwner()).to.equal(ethers.ZeroAddress);
    await expect(registry.setSuspended(1, false)).to.be.revertedWith('not authority');
    await registry.connect(nominee).setSuspended(1, false);
    expect(await registry.isActiveIssuer(school.address)).to.equal(true);
  });
  it('rejects unauthorised nomination, zero nomination and acceptance by others', async function () {
    await expect(registry.connect(outsider).transferOwnership(nominee.address)).to.be.revertedWith('not authority');
    await expect(registry.transferOwnership(ethers.ZeroAddress)).to.be.revertedWith('zero address');
    await expect(registry.connect(nominee).acceptOwnership()).to.be.revertedWith('not nominated');
    await registry.transferOwnership(nominee.address);
    await expect(registry.connect(outsider).acceptOwnership()).to.be.revertedWith('not nominated');
  });
  it('excludes both registered and pending institution wallets from nomination', async function () {
    await expect(registry.transferOwnership(school.address)).to.be.revertedWith('authority wallet in use');
    await registry.connect(outsider).requestRegistration('Pending Synthetic School', 'PEND', '');
    await expect(registry.transferOwnership(outsider.address)).to.be.revertedWith('authority wallet in use');
  });
  it('blocks nominee registration and invalidates a replaced nomination', async function () {
    await registry.transferOwnership(nominee.address);
    await expect(registry.connect(nominee).requestRegistration('Nominee School', 'NS', '')).to.be.revertedWith('authority cannot register');
    await registry.transferOwnership(outsider.address);
    await expect(registry.connect(nominee).acceptOwnership()).to.be.revertedWith('not nominated');
    await registry.connect(outsider).acceptOwnership();
    await expect(registry.connect(outsider).acceptOwnership()).to.be.revertedWith('not nominated');
  });
  it('demonstrates identical packed bytes and hashes for adjacent-string boundaries', function () {
    const salt = ethers.keccak256(ethers.toUtf8Bytes('fixed synthetic evidence salt'));
    const a = ethers.solidityPacked(['string', 'string', 'bytes32'], ['AB', 'C', salt]);
    const b = ethers.solidityPacked(['string', 'string', 'bytes32'], ['A', 'BC', salt]);
    expect(a).to.equal(b);
    expect(ethers.keccak256(a)).to.equal(ethers.keccak256(b));
    const abi = ethers.AbiCoder.defaultAbiCoder();
    expect(abi.encode(['string', 'string', 'bytes32'], ['AB', 'C', salt])).not.to.equal(abi.encode(['string', 'string', 'bytes32'], ['A', 'BC', salt]));
  });
  it('returns Revoked for a replaced predecessor and Valid for its successor', async function () {
    const cert = await (await ethers.getContractFactory('CertificateRegistryV2_2')).deploy(await registry.getAddress());
    await cert.waitForDeployment();
    const hash = s => ethers.keccak256(ethers.toUtf8Bytes(s));
    const args = [hash('stable credential'), hash('identity'), hash('metadata'), hash('pdf')];
    const first = await cert.connect(school).issueCertificate.staticCall(...args, ethers.ZeroHash);
    await cert.connect(school).issueCertificate(...args, ethers.ZeroHash);
    await expect(cert.connect(school).issueCertificate(...args, first)).to.be.revertedWith('revoke before replacement');
    await cert.connect(school).revokeCertificate(first, hash('correction reason'));
    const next = await cert.connect(school).issueCertificate.staticCall(...args, first);
    await cert.connect(school).issueCertificate(...args, first);
    expect(await cert.latestByInstitutionAndLogicalId(1, args[0])).to.equal(next);
    expect((await cert.verifyCertificate(first))[2]).to.equal(1n);
    expect((await cert.verifyCertificate(next))[2]).to.equal(0n);
  });
});
