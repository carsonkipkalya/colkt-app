/**
 * Central frontend/backend command contract.
 *
 * Every Tauri command exposed to the frontend must be declared here, mapping
 * the command name to its argument and result types. `src/services/ipc.ts`
 * derives its public API from this map, so callers cannot select arbitrary
 * argument or result types and unknown command names fail type-checking.
 *
 * Keep payload types consistent with `docs/API.md` and the Rust command
 * signatures.
 */
import type {
  CreateCrateInput,
  Crate,
  CrateItems,
  CrateList,
  CratePatch,
} from './crates'
import type {
  BookTracking,
  CreateMediaItemInput,
  ListQuery,
  MediaItemDetail,
  MediaItemList,
  MovieTracking,
  MutationResult,
  ShowTracking,
  UpdateMediaItemInput,
} from './library'
import type {
  BookTrackingPatch,
  EpisodeTracking,
  EpisodeTrackingPatch,
  MovieTrackingPatch,
  ShowProgress,
  ShowTrackingPatch,
  TrackedItemList,
} from './tracking'
import type {
  LinkResourceInput,
  LocalResourceList,
  LocalResourceQuery,
  UnlinkResourceInput,
} from './local-resources'

export type PingResponse = {
  ok: true
}

export interface CommandContracts {
  ping: {
    args: void
    result: PingResponse
  }
  list_media_items: {
    args: { query?: ListQuery | null }
    result: MediaItemList
  }
  get_media_item: {
    args: { input: { id: string } }
    result: MediaItemDetail
  }
  create_media_item: {
    args: { input: CreateMediaItemInput }
    result: MediaItemDetail
  }
  update_media_item: {
    args: { input: UpdateMediaItemInput }
    result: MediaItemDetail
  }
  delete_media_item: {
    args: { input: { id: string } }
    result: MutationResult
  }
  update_movie_tracking: {
    args: { input: MovieTrackingPatch }
    result: MovieTracking
  }
  update_show_tracking: {
    args: { input: ShowTrackingPatch }
    result: ShowTracking
  }
  update_book_tracking: {
    args: { input: BookTrackingPatch }
    result: BookTracking
  }
  update_episode_tracking: {
    args: { input: EpisodeTrackingPatch }
    result: EpisodeTracking
  }
  get_show_progress: {
    args: { input: { id: string } }
    result: ShowProgress
  }
  list_tracked_items: {
    args: void
    result: TrackedItemList
  }
  list_crates: {
    args: void
    result: CrateList
  }
  create_crate: {
    args: { input: CreateCrateInput }
    result: Crate
  }
  update_crate: {
    args: { input: CratePatch }
    result: Crate
  }
  delete_crate: {
    args: { input: { id: string } }
    result: MutationResult
  }
  list_crate_items: {
    args: { input: { crateId: string } }
    result: CrateItems
  }
  add_to_crate: {
    args: { input: { crateId: string; mediaItemId: string } }
    result: MutationResult
  }
  remove_from_crate: {
    args: { input: { crateId: string; mediaItemId: string } }
    result: MutationResult
  }
  list_local_resources: {
    args: { query?: LocalResourceQuery | null }
    result: LocalResourceList
  }
  link_local_resource: {
    args: { input: LinkResourceInput }
    result: MutationResult
  }
  unlink_local_resource: {
    args: { input: UnlinkResourceInput }
    result: MutationResult
  }
}
