// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IInstitutionRegistryV2_2 {
    function institutionIdOf(address wallet) external view returns (uint256);
    function isActiveIssuer(address wallet) external view returns (bool);
    function canManageCertificates(address wallet, uint256 institutionId) external view returns (bool);
    function institutionStatus(uint256 institutionId) external view returns (uint8);
}

/// @notice Privacy-preserving credentials: never put names, matric numbers, emails or raw CIDs on chain.
/// @dev Off-chain encrypted records must be authenticated by their metadataCommitment and document SHA-256.
contract CertificateRegistryV2_2 {
    IInstitutionRegistryV2_2 public immutable registry;
    enum VerificationStatus { Valid, Revoked, Superseded, InstitutionRevoked }
    struct Certificate {
        address originalIssuer;
        uint256 institutionId;
        bytes32 identityCommitment;
        bytes32 metadataCommitment;
        bytes32 docHash;
        bytes32 logicalId;
        bytes32 supersedes;
        uint64 issuedAt;
        uint64 revokedAt;
        bool revoked;
        bytes32 revocationReasonCommitment;
    }
    mapping(bytes32 => Certificate) public certificates;
    mapping(uint256 => mapping(bytes32 => bytes32)) public latestByInstitutionAndLogicalId;
    event CertificateIssued(bytes32 indexed certificateId, bytes32 indexed logicalId, uint256 indexed institutionId, address issuer, bytes32 docHash, bytes32 metadataCommitment);
    event CertificateRevoked(bytes32 indexed certificateId, uint256 indexed institutionId, address actor, bytes32 reasonCommitment);

    constructor(address registryAddress) {
        require(registryAddress != address(0), "zero registry");
        require(registryAddress.code.length > 0, "registry not contract");
        registry = IInstitutionRegistryV2_2(registryAddress);
    }

    /// @param logicalId A non-reversible, salted digest identifying a credential within an institution.
    /// @param identityCommitment Salted commitment to holder identity, not a raw ID hash.
    /// @param metadataCommitment Commitment to canonical off-chain metadata, including encrypted storage reference.
    /// @param docHash SHA-256 digest of exact certificate PDF bytes.
    function issueCertificate(bytes32 logicalId, bytes32 identityCommitment, bytes32 metadataCommitment, bytes32 docHash, bytes32 supersedes)
        external returns (bytes32 certificateId)
    {
        require(registry.isActiveIssuer(msg.sender), "inactive institution");
        require(logicalId != bytes32(0) && identityCommitment != bytes32(0) && metadataCommitment != bytes32(0) && docHash != bytes32(0), "zero digest");
        uint256 institutionId = registry.institutionIdOf(msg.sender);
        bytes32 previous = latestByInstitutionAndLogicalId[institutionId][logicalId];
        if (previous == bytes32(0)) {
            require(supersedes == bytes32(0), "unexpected predecessor");
        } else {
            require(supersedes == previous, "wrong predecessor");
            require(certificates[previous].revoked, "revoke before replacement");
        }
        certificateId = keccak256(abi.encode(block.chainid, address(this), institutionId, logicalId, previous, identityCommitment, metadataCommitment, docHash));
        require(certificates[certificateId].institutionId == 0, "already issued");
        certificates[certificateId] = Certificate(msg.sender, institutionId, identityCommitment, metadataCommitment, docHash, logicalId, previous, uint64(block.timestamp), 0, false, bytes32(0));
        latestByInstitutionAndLogicalId[institutionId][logicalId] = certificateId;
        emit CertificateIssued(certificateId, logicalId, institutionId, msg.sender, docHash, metadataCommitment);
    }

    /// @notice Reason is committed rather than published, avoiding accidental PII disclosure.
    function revokeCertificate(bytes32 certificateId, bytes32 reasonCommitment) external {
        Certificate storage c = certificates[certificateId];
        require(c.institutionId != 0, "not found");
        require(registry.canManageCertificates(msg.sender, c.institutionId), "not authorized manager");
        require(!c.revoked, "already revoked");
        require(reasonCommitment != bytes32(0), "reason required");
        c.revoked = true;
        c.revokedAt = uint64(block.timestamp);
        c.revocationReasonCommitment = reasonCommitment;
        emit CertificateRevoked(certificateId, c.institutionId, msg.sender, reasonCommitment);
    }

    /// @notice Status alone does not prove the holder's identity or authenticate a presented PDF.
    function verifyCertificate(bytes32 certificateId)
        external view returns (Certificate memory record, bool currentlyValid, VerificationStatus status)
    {
        record = certificates[certificateId];
        require(record.institutionId != 0, "not found");
        if (record.revoked) return (record, false, VerificationStatus.Revoked);
        if (latestByInstitutionAndLogicalId[record.institutionId][record.logicalId] != certificateId)
            return (record, false, VerificationStatus.Superseded);
        if (registry.institutionStatus(record.institutionId) == 3)
            return (record, false, VerificationStatus.InstitutionRevoked);
        return (record, true, VerificationStatus.Valid);
    }
}
