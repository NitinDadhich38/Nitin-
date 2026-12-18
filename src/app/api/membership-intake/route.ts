export async function POST() {
  return Response.json({ error: "Please sign in to complete your questionnaire." }, { status: 410 });
}
