import { CategorySchema } from '@expense/shared/schemas/category'

describe('@expense/shared resolves under Jest', () => {
  it('CategorySchema parses a valid category input', () => {
    const result = CategorySchema.safeParse({
      name: 'Travel',
      description: 'Business travel expenses',
    })
    expect(result.success).toBe(true)
  })
})
