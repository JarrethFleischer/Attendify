import { MapWrapper } from '../../components/MapWrapper'
import { PrimaryButton } from '../../components/PrimaryButton'

export function BoundarySetupPage() {
  return (
    <section>
      <h1>Boundaries</h1>
      <p>Set the geofence staff must be inside to check in.</p>
      <MapWrapper />
      <PrimaryButton type="button">Save boundary</PrimaryButton>
    </section>
  )
}
