import { invokeCommand } from './ipc'
import type {
  CreateCrateInput,
  Crate,
  CrateItems,
  CrateList,
  CratePatch,
} from '../types/crates'
import type { MutationResult } from '../types/library'

export function listCrates(): Promise<CrateList> {
  return invokeCommand('list_crates')
}

export function createCrate(input: CreateCrateInput): Promise<Crate> {
  return invokeCommand('create_crate', { input })
}

export function updateCrate(input: CratePatch): Promise<Crate> {
  return invokeCommand('update_crate', { input })
}

export function deleteCrate(id: string): Promise<MutationResult> {
  return invokeCommand('delete_crate', { input: { id } })
}

export function listCrateItems(crateId: string): Promise<CrateItems> {
  return invokeCommand('list_crate_items', { input: { crateId } })
}

export function addToCrate(
  crateId: string,
  mediaItemId: string,
): Promise<MutationResult> {
  return invokeCommand('add_to_crate', { input: { crateId, mediaItemId } })
}

export function removeFromCrate(
  crateId: string,
  mediaItemId: string,
): Promise<MutationResult> {
  return invokeCommand('remove_from_crate', {
    input: { crateId, mediaItemId },
  })
}
