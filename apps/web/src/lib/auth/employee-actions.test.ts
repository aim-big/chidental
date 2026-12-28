import { describe, it, expect, vi, beforeEach } from 'vitest'

const createUser = vi.fn()
const insert = vi.fn()
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/auth/require-permission', () => ({
  requirePermission: async () => ({ ok: true, userId: 'admin', actorName: 'Admin' }),
}))
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ auth: { admin: { createUser } }, from: () => ({ insert }) }),
}))

import { createEmployee } from './employee-actions'
import { usernameToEmail } from './username'

const create = (username: string, fullName = '') =>
  createEmployee({ username, fullName, pin: '123456', roleId: 'r1' })

beforeEach(() => {
  createUser.mockReset().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null })
  insert.mockReset().mockResolvedValue({ error: null })
})

describe('createEmployee User ID', () => {
  it('accepts a name typed with spaces, and login resolves it to the same account', async () => {
    expect(await create(' Jia  Ying ')).toEqual({ ok: true })
    expect(insert.mock.calls[0][0]).toMatchObject({ username: 'Jia_Ying', full_name: 'Jia  Ying' })
    const { email } = createUser.mock.calls[0][0]
    expect(email).toBe('jia_ying@chidentallab.local')
    for (const typed of ['Jia Ying', 'jia ying ', 'Jia_Ying']) expect(usernameToEmail(typed)).toBe(email)
  })

  it('leaves existing-style User IDs unchanged', async () => {
    await create('big_Accountant', 'Rebecca')
    expect(insert.mock.calls[0][0]).toMatchObject({ username: 'big_Accountant', full_name: 'Rebecca' })
    expect(createUser.mock.calls[0][0].email).toBe('big_accountant@chidentallab.local')
  })

  it.each(['ab', '   ', 'jia@ying', '嘉颖嘉颖'])('still rejects %j', async username => {
    expect(await create(username)).toMatchObject({ ok: false })
    expect(createUser).not.toHaveBeenCalled()
  })
})
