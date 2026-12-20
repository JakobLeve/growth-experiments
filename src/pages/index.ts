import type { APIRoute } from "astro";
import { detectLang } from "../i18n/routes";

export const prerender = false;

/** The root sends visitors to the home page in their browser language. */
export const GET: APIRoute = ({ request, url }) => {
  const lang = detectLang(request.headers.get("accept-language"));
  return Response.redirect(new URL(`/${lang}/${url.search}`, url), 302);
};
