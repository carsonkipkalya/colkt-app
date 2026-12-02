import { invokeCommand } from './ipc'
import type {
  LinkResourceInput,
  LocalResourceList,
  LocalResourceQuery,
  UnlinkResourceInput,
} from '../types/local-resources'
import type { MutationResult } from '../types/library'

export function listLocalResources(
  query?: LocalResourceQuery,
): Promise<LocalResourceList> {
  return invokeCommand('list_local_resources', { query: query ?? null })
}

export function linkLocalResource(
  input: LinkResourceInput,
): Promise<MutationResult> {
  return invokeCommand('link_local_resource', { input })
}

export function unlinkLocalResource(
  input: UnlinkResourceInput,
): Promise<MutationResult> {
  return invokeCommand('unlink_local_resource', { input })
}
