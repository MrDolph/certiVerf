import { InstitutionKeyRotated, InstitutionStatusChanged, RegistrationApproved, RegistrationRejected, RegistrationRequested } from "../generated/InstitutionRegistryV2_2/InstitutionRegistryV2_2";
import { V22InstitutionKeyRotated, V22InstitutionStatusChanged, V22RegistrationApproved, V22RegistrationRejected, V22RegistrationRequested } from "../generated/schema";

export function handleInstitutionKeyRotated(event: InstitutionKeyRotated): void {
  let row = new V22InstitutionKeyRotated(event.transaction.hash.concatI32(event.logIndex.toI32()));
  row.institutionId = event.params.institutionId;
  row.previousWallet = event.params.previousWallet;
  row.currentWallet = event.params.currentWallet;
  row.blockNumber = event.block.number;
  row.blockTimestamp = event.block.timestamp;
  row.transactionHash = event.transaction.hash;
  row.save();
}

export function handleInstitutionStatusChanged(event: InstitutionStatusChanged): void {
  let row = new V22InstitutionStatusChanged(event.transaction.hash.concatI32(event.logIndex.toI32()));
  row.institutionId = event.params.institutionId;
  row.status = event.params.status;
  row.blockNumber = event.block.number;
  row.blockTimestamp = event.block.timestamp;
  row.transactionHash = event.transaction.hash;
  row.save();
}

export function handleRegistrationApproved(event: RegistrationApproved): void {
  let row = new V22RegistrationApproved(event.transaction.hash.concatI32(event.logIndex.toI32()));
  row.institutionId = event.params.institutionId;
  row.wallet = event.params.wallet;
  row.blockNumber = event.block.number;
  row.blockTimestamp = event.block.timestamp;
  row.transactionHash = event.transaction.hash;
  row.save();
}

export function handleRegistrationRejected(event: RegistrationRejected): void {
  let row = new V22RegistrationRejected(event.transaction.hash.concatI32(event.logIndex.toI32()));
  row.wallet = event.params.wallet;
  row.blockNumber = event.block.number;
  row.blockTimestamp = event.block.timestamp;
  row.transactionHash = event.transaction.hash;
  row.save();
}

export function handleRegistrationRequested(event: RegistrationRequested): void {
  let row = new V22RegistrationRequested(event.transaction.hash.concatI32(event.logIndex.toI32()));
  row.wallet = event.params.wallet;
  row.blockNumber = event.block.number;
  row.blockTimestamp = event.block.timestamp;
  row.transactionHash = event.transaction.hash;
  row.save();
}
