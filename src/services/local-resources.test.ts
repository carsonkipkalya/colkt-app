import { beforeEach, describe, expect, it, vi } from 'vitest'
import { invokeCommand } from './ipc'
import {
  linkLocalResource,
  listLocalResources,
  unlinkLocalResource,
} from './local-resources'

vi.mock('./ipc', () => ({
  invokeCommand: vi.fn(),
}))

const mockedInvokeCommand = vi.mocked(invokeCommand)

describe('local resource service', () => {
  beforeEach(() => {
    mockedInvokeCommand.mockReset()
    mockedInvokeCommand.mockResolvedValue({} as never)
  })

  it('lists resources without a query', async () => {
    await listLocalResources()

    expect(mockedInvokeCommand).toHaveBeenCalledWith('list_local_resources', {
      query: null,
    })
  })

  it('passes paging queries through', async () => {
    await listLocalResources({ offset: 20, limit: 10 })

    expect(mockedInvokeCommand).toHaveBeenCalledWith('list_local_resources', {
      query: { offset: 20, limit: 10 },
    })
  })

  it('sends link and unlink payloads as input objects', async () => {
    const link = {
      resourceId: 'res_1',
      mediaItemId: 'med_1',
      kind: 'subtitle' as const,
      subtitleLanguage: 'en-GB',
    }
    const unlink = {
      resourceId: 'res_1',
      mediaItemId: 'med_1',
      kind: 'subtitle' as const,
    }

    await linkLocalResource(link)
    await unlinkLocalResource(unlink)

    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(1, 'link_local_resource', {
      input: link,
    })
    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(
      2,
      'unlink_local_resource',
      { input: unlink },
    )
  })
})
