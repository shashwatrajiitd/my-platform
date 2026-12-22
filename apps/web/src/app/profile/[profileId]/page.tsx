import { notFound, redirect } from 'next/navigation'

const sections = new Map([
  ['recruiter', 'experience'],
  ['developer', 'lab'],
  ['adventurer', 'work'],
  ['stalker', 'about'],
])

export default function ProfilePage({ params }: { params: { profileId: string } }) {
  const section = sections.get(params.profileId.toLowerCase())
  if (!section) notFound()
  redirect('/#' + section)
}
