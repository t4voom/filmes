import { Avatar } from '@/components/ui/avatar'
import type { Profile } from '@/data/me'

export function PeopleStack({ people, size = 28 }: { people: (Profile | null | undefined)[]; size?: number }) {
  return (
    <span className="flex -space-x-2">
      {people.filter(Boolean).map((p) => (
        <Avatar key={p!.id} src={p!.avatar_url} name={p!.display_name} color={p!.color} size={size} />
      ))}
    </span>
  )
}
