import { redirect } from '@sveltejs/kit'

// Kept prerendered so the old address still answers (a redirect page)
export const prerender = true

export function load() {
  redirect(307, '/resources')
}
