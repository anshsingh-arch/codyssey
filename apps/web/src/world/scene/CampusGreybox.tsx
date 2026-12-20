import { memo } from 'react'
import { campus } from '../config/campus'
import type { DistrictId } from '../config/types'
import { DistrictGreybox } from '../districts/DistrictGreybox'
import { ArrivalCourt } from '../greybox/ArrivalCourt'
import { AstraObservatory } from '../greybox/AstraObservatory'
import { CampusBenches } from '../greybox/CampusBenches'
import { KnowledgePlaza } from '../greybox/KnowledgePlaza'
import type { ObjectiveId } from '../interactions/districtScenes'
import { CampusLandscape } from '../terrain/CampusLandscape'
import { CampusRoutes } from '../terrain/CampusRoutes'
import { CampusTerrain } from '../terrain/CampusTerrain'
import { computeRealStageCount } from '../../ui/minimap/campusMapData'

function isDistrictCompleted(id: DistrictId, progress: readonly ObjectiveId[]): boolean {
  if (id === 'learn') return progress.includes('learn') || progress.includes('teacher')
  if (id === 'teach') return progress.includes('student')
  if (id === 'practice') return progress.includes('practice')
  return progress.includes('compete')
}

export const CampusGreybox = memo(function CampusGreybox({
  progress = [],
  reducedMotion = false,
}: {
  progress?: readonly ObjectiveId[]
  reducedMotion?: boolean
}) {
  const completedStages = computeRealStageCount(progress)

  return (
    <group name="Knowledge Campus Realistic Exterior">
      <CampusTerrain reducedMotion={reducedMotion} />
      <CampusLandscape reducedMotion={reducedMotion} />
      <CampusRoutes />
      <ArrivalCourt reducedMotion={reducedMotion} />
      <KnowledgePlaza completedStages={completedStages} reducedMotion={reducedMotion} />
      <CampusBenches />
      <AstraObservatory />
      {campus.districts.map((district) => (
        <DistrictGreybox
          key={district.id}
          district={district}
          completed={isDistrictCompleted(district.id, progress)}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  )
})
