import type { DistrictId } from '../../config/types'
import type { GraphicsSettings } from '../../config/graphics'
import { roomNpc, rooms } from '../../interactions/districtScenes'
import { Avatar } from '../../player/Avatar'
import { ClassroomArchitecture, palette } from './ClassroomArchitecture'
import { ClassroomDetails } from './ClassroomDetails'
import { ClassroomFurniture } from './ClassroomFurniture'
import { ClassroomLighting } from './ClassroomLighting'
import { RoomThemeProps } from './RoomThemeProps'
import { WrestleManiaArenaProps } from './WrestleManiaArenaProps'

const SEAT_COLORS: Record<DistrictId, string> = {
  learn: palette.mutedTeal,
  practice: '#2b6a70',
  teach: '#65567d',
  compete: '#8c2323',
}

export function ClassroomRoom({ id = 'learn', settings }: { id?: DistrictId; settings: GraphicsSettings }) {
  const room = rooms[id]
  return (
    <group name={room.name}>
      <ClassroomLighting settings={settings} variant={id} />
      <ClassroomArchitecture variant={id} />
      <ClassroomFurniture
        boardVariant={id}
        seatColor={SEAT_COLORS[id]}
        showStudents={id === 'learn'}
        showInstructorDesk={id !== 'teach' && id !== 'compete'}
      />
      <ClassroomDetails variant={id} />
      <RoomThemeProps variant={id} />
      {id === 'compete' && <WrestleManiaArenaProps />}
      {id !== 'teach' && id !== 'compete' && <Avatar at={roomNpc} color={room.accent} />}
    </group>
  )
}
