import { WorkoutSheetEditor } from "../../workout-sheet-editor";

export const metadata = { title: "Editar ficha" };

export default async function EditWorkoutPage({
  params,
}: {
  params: Promise<{ sheetId: string }>;
}) {
  const { sheetId } = await params;
  return <WorkoutSheetEditor sheetId={sheetId} />;
}
