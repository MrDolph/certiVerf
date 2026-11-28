import { CertificateIssued, CertificateRevoked } from "../generated/CertificateRegistryV2_2/CertificateRegistryV2_2";
import { V22CertificateIssued, V22CertificateRevoked } from "../generated/schema";

export function handleCertificateIssued(event: CertificateIssued): void {
  let row = new V22CertificateIssued(event.transaction.hash.concatI32(event.logIndex.toI32()));
  row.certificateId = event.params.certificateId;
  row.logicalId = event.params.logicalId;
  row.institutionId = event.params.institutionId;
  row.issuer = event.params.issuer;
  row.docHash = event.params.docHash;
  row.metadataCommitment = event.params.metadataCommitment;
  row.blockNumber = event.block.number;
  row.blockTimestamp = event.block.timestamp;
  row.transactionHash = event.transaction.hash;
  row.save();
}

export function handleCertificateRevoked(event: CertificateRevoked): void {
  let row = new V22CertificateRevoked(event.transaction.hash.concatI32(event.logIndex.toI32()));
  row.certificateId = event.params.certificateId;
  row.institutionId = event.params.institutionId;
  row.actor = event.params.actor;
  row.reasonCommitment = event.params.reasonCommitment;
  row.blockNumber = event.block.number;
  row.blockTimestamp = event.block.timestamp;
  row.transactionHash = event.transaction.hash;
  row.save();
}
