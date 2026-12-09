import "server-only";
import { cache } from "react";
import { getSiteSettings } from "../../lib/site-database";
import { defaultSiteSettings } from "../site-defaults";

export const readBlogSiteSettings = cache(() => getSiteSettings().catch(() => defaultSiteSettings));
