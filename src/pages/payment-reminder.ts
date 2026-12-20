import type { APIRoute } from "astro";
import { detectLang, toolPath } from "../i18n/routes";

export const prerender = false;

export const GET: APIRoute = ({ request, url }) => {
  const target = toolPath("payment_reminder", detectLang(request.headers.get("accept-language")));
  return Response.redirect(new URL(target + url.search, url), 302);
};
