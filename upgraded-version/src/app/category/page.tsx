import { permanentRedirect } from "next/navigation";

export default function LegacyCategoriesRedirect() {
  permanentRedirect("/categories");
}
