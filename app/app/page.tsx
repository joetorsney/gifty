import { redirect } from "next/navigation";

// /app on its own has no content; send people to the home page.
export default function AppIndex() {
  redirect("/app/home");
}
