import { PrimaryButton } from '../../components/PrimaryButton'

export function WorkHoursPage() {
  return (
    <section>
      <h1>Work hours</h1>
      <p>Set the expected start and end of the work day.</p>
      <form>
        <label>
          Start
          <input type="time" name="start" defaultValue="09:00" />
        </label>
        <label>
          End
          <input type="time" name="end" defaultValue="17:00" />
        </label>
        <PrimaryButton type="button">Save hours</PrimaryButton>
      </form>
    </section>
  )
}
