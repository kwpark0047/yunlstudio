import { defineMcp } from "@lovable.dev/mcp-js";
import listPostsTool from "./tools/list-posts";
import listArtworksTool from "./tools/list-artworks";
import listAnnouncementsTool from "./tools/list-announcements";
import getStudioInfoTool from "./tools/get-studio-info";

export default defineMcp({
  name: "yeon-studio-mcp",
  title: "Yeon Studio",
  version: "0.1.0",
  instructions:
    "Read-only tools for Yeon Studio (연 스튜디오). Use list_posts for notices/news, list_artworks for gallery items, list_announcements for active banners, and get_studio_info for studio introduction content.",
  tools: [listPostsTool, listArtworksTool, listAnnouncementsTool, getStudioInfoTool],
});