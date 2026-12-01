import { beforeEach, describe, expect, it, vi } from 'vitest'
import { invokeCommand } from './ipc'
import {
  createMediaItem,
  deleteMediaItem,
  getMediaItem,
  listMediaItems,
  updateMediaItem,
} from './library'

vi.mock('./ipc', () => ({
  invokeCommand: vi.fn(),
}))

const mockedInvokeCommand = vi.mocked(invokeCommand)

describe('library service', () => {
  beforeEach(() => {
    mockedInvokeCommand.mockReset()
    mockedInvokeCommand.mockResolvedValue({} as never)
  })

  it('lists with no query as an explicit null', async () => {
    await listMediaItems()

    expect(mockedInvokeCommand).toHaveBeenCalledWith('list_media_items', {
      query: null,
    })
  })

  it('passes list filters through unchanged', async () => {
    const query = {
      mediaType: 'book' as const,
      search: 'piranesi',
      sort: 'title' as const,
      offset: 0,
      limit: 25,
    }

    await listMediaItems(query)

    expect(mockedInvokeCommand).toHaveBeenCalledWith('list_media_items', {
      query,
    })
  })

  it('wraps identifiers in the documented input object', async () => {
    await getMediaItem('med_1')
    await deleteMediaItem('med_1')

    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(1, 'get_media_item', {
      input: { id: 'med_1' },
    })
    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(
      2,
      'delete_media_item',
      { input: { id: 'med_1' } },
    )
  })

  it('sends create and update payloads as input objects', async () => {
    const createInput = {
      mediaType: 'movie' as const,
      title: 'Perfect Days',
      releaseYear: 2023,
      runtimeSeconds: 5_400,
    }
    const updateInput = {
      id: 'med_1',
      description: null,
    }

    await createMediaItem(createInput)
    await updateMediaItem(updateInput)

    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(
      1,
      'create_media_item',
      { input: createInput },
    )
    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(
      2,
      'update_media_item',
      { input: updateInput },
    )
  })
})
