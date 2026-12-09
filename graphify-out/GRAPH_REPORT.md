# Graph Report - yunlstudio  (2026-12-09)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1102 nodes · 3094 edges · 80 communities (46 shown, 34 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6a24bd7a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- toast
- App.tsx
- AdminEdgeLogs.tsx
- cn
- devDependencies
- dependencies
- sidebar.tsx
- mobile-theme-fade.py
- hooks/use-toast.ts
- package.json
- AdminTheme.tsx
- react
- send-reservation-email/index.ts
- compilerOptions
- zod
- useTheme.tsx
- public.reservations
- components.json
- useTheme.system-fade.test.tsx
- DesignLibrary.tsx
- compilerOptions
- ParticleBackground.tsx
- carousel.tsx
- manifest.json
- DesignLibrary
- brokeredPreviewStorage
- 20260211141112_47bc23af-2126-44a3-a284-273d3d96226b.sql
- class-variance-authority
- chart.tsx
- command.tsx
- types.ts
- compilerOptions
- sheet.tsx
- public.posts
- scripts
- functions/mcp/index.ts
- drawer.tsx
- navigation-menu.tsx
- sonner.tsx
- @vitejs/plugin-react-swc
- public.edge_request_logs
- themeHslToHex
- 20260211141558_f6a9cd53-881f-4244-80b2-be24309e19eb.sql
- tailwindcss
- input-otp.tsx
- SidebarContext
- 20260709060733_658a07ad-82e9-4526-b1fe-1ec23e6bb934.sql
- @radix-ui/react-aspect-ratio
- @radix-ui/react-collapsible
- 20260214122143_5683482c-31c5-400d-89fb-8ce79e85dddb.sql
- 20260528005737_d3d17603-f79b-4e1f-ab56-b7fc7f40c30f.sql
- input-otp
- @radix-ui/react-accordion
- @radix-ui/react-dialog
- @radix-ui/react-hover-card
- @radix-ui/react-popover
- @radix-ui/react-progress
- @radix-ui/react-slot
- @radix-ui/react-tabs
- @radix-ui/react-toggle
- react-resizable-panels
- recharts
- tailwind-merge
- @types/dompurify@^3.2.0
- 20260310064652_e50be527-8e3c-474d-a007-c72eab1b99c9.sql

## God Nodes (most connected - your core abstractions)
1. `cn()` - 232 edges
2. `react` - 78 edges
3. `Button` - 65 edges
4. `lucide-react` - 53 edges
5. `toast()` - 52 edges
6. `AdminTheme()` - 51 edges
7. `Input` - 39 edges
8. `DesignLibrary()` - 36 edges
9. `supabase` - 32 edges
10. `AdminEdgeLogs()` - 31 edges

## Surprising Connections (you probably didn't know these)
- `posts_is_notice_idx` --indexes--> `public.posts`  [EXTRACTED]
  drizzle/migrations/0000_posts_is_notice.sql → supabase/migrations/20260212161151_e487d405-8ec0-407f-93d4-eeb4d02c7441.sql
- `removeCombo()` --calls--> `toast()`  [EXTRACTED]
  src/components/admin/theme/DesignLibrary.tsx → src/hooks/use-toast.ts
- `CommandShortcut()` --calls--> `cn()`  [EXTRACTED]
  src/components/ui/command.tsx → src/lib/utils.ts
- `AccordionContent` --calls--> `cn()`  [EXTRACTED]
  src/components/ui/accordion.tsx → src/lib/utils.ts
- `AccordionItem` --calls--> `cn()`  [EXTRACTED]
  src/components/ui/accordion.tsx → src/lib/utils.ts

## Import Cycles
- None detected.

## Communities (80 total, 34 thin omitted)

### Community 0 - "toast"
Cohesion: 0.06
Nodes (79): @hookform/resolvers, react-hook-form, PurchaseInquiryForm(), onSubmit(), PurchaseInquiryFormProps, purchaseSchema, PurchaseValues, InquiryForm() (+71 more)

### Community 1 - "App.tsx"
Cohesion: 0.05
Nodes (69): framer-motion, lucide-react, react-helmet-async, react-router-dom, @tanstack/react-query, App(), ParticleBackground, queryClient (+61 more)

### Community 2 - "AdminEdgeLogs.tsx"
Cohesion: 0.07
Nodes (45): date-fns, CopyIconButton(), CopyIconButtonProps, SyntaxHighlightedJson(), Card, CardContent, CardDescription, CardHeader (+37 more)

### Community 3 - "cn"
Cohesion: 0.07
Nodes (45): Breadcrumb, BreadcrumbEllipsis(), BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator(), CardFooter (+37 more)

### Community 4 - "devDependencies"
Cohesion: 0.05
Nodes (44): devDependencies, autoprefixer@^10.4.21, drizzle-kit@0.x, drizzle-orm@0.x, eslint@^9.32.0, @eslint/js@^9.32.0, eslint-plugin-react-hooks@^5.2.0, eslint-plugin-react-refresh@^0.4.20 (+36 more)

### Community 5 - "dependencies"
Cohesion: 0.05
Nodes (42): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, date-fns@^3.6.0, embla-carousel-react@^8.6.0, framer-motion@^12.34.0, @hookform/resolvers@^3.10.0, lucide-react@^0.462.0 (+34 more)

### Community 6 - "sidebar.tsx"
Cohesion: 0.08
Nodes (31): adminOnlyItems, AdminSidebar(), menuItems, NavLink, NavLinkCompatProps, Separator, Sidebar, SidebarContent (+23 more)

### Community 7 - "mobile-theme-fade.py"
Cohesion: 0.11
Nodes (12): arm_page(), check(), main(), os_case(), tap_mode(), ui_case(), verify_fade(), check() (+4 more)

### Community 8 - "hooks/use-toast.ts"
Cohesion: 0.11
Nodes (25): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+17 more)

### Community 9 - "package.json"
Cohesion: 0.07
Nodes (28): cmdk@^1.1.1, dompurify@^3.3.3, @radix-ui/react-alert-dialog@^1.1.14, @radix-ui/react-menubar@^1.1.15, @radix-ui/react-radio-group@^1.3.7, @radix-ui/react-select@^2.2.5, @radix-ui/react-separator@^1.1.7, @radix-ui/react-switch@^1.2.5 (+20 more)

### Community 10 - "AdminTheme.tsx"
Cohesion: 0.13
Nodes (23): AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay, AlertDialogTitle (+15 more)

### Community 11 - "react"
Cohesion: 0.10
Nodes (18): @radix-ui/react-slider@^1.3.5, @radix-ui/react-slider, react, AccordionContent, AccordionItem, AccordionTrigger, Avatar, AvatarFallback (+10 more)

### Community 12 - "send-reservation-email/index.ts"
Cohesion: 0.18
Nodes (17): corsHeaders, corsHeaders, corsHeaders, buildAdminHtml(), buildUserHtml(), corsHeaders, safeHtml(), alreadySent() (+9 more)

### Community 13 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+12 more)

### Community 14 - "zod"
Cohesion: 0.19
Nodes (12): @lovable.dev/mcp-js@^0.20.0, zod@^3.25.76, @lovable.dev/mcp-js, @supabase/supabase-js, zod, adminClient(), insertLog(), ToolResult (+4 more)

### Community 15 - "useTheme.tsx"
Cohesion: 0.18
Nodes (16): applyThemeToDOM(), buildPaletteCss(), buildSectionColorCss(), buildStyleCss(), ButtonStyle, defaultLayout, defaultTheme, getStoredMode() (+8 more)

### Community 16 - "public.reservations"
Cohesion: 0.18
Nodes (11): public.reservations, idx_reservations_session, idx_reservations_user, public.enforce_session_capacity(), public.get_available_sessions(), public.program_sessions, trg_enforce_session_capacity, trg_program_sessions_updated_at (+3 more)

### Community 17 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 18 - "useTheme.system-fade.test.tsx"
Cohesion: 0.16
Nodes (11): @testing-library/react@^16.0.0, vitest@^3.2.4, @testing-library/react, vitest, DesignLibraryProps, Probe(), listeners, Probe() (+3 more)

### Community 19 - "DesignLibrary.tsx"
Cohesion: 0.18
Nodes (15): btnStyle(), BUTTON_LABEL, COLOR_FIELDS, ComboPayload, ComboPreview(), ComboPreviewProps, DESIGN_COMBOS, DesignCombo (+7 more)

### Community 20 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleDetection, moduleResolution, noEmit (+7 more)

### Community 21 - "ParticleBackground.tsx"
Cohesion: 0.21
Nodes (9): DustParticles(), isWebGLAvailable(), ParticleBackground(), PASTEL_COLORS, SafeBackground, FADE, resolveDark(), StaticBackground() (+1 more)

### Community 22 - "carousel.tsx"
Cohesion: 0.17
Nodes (13): Carousel, CarouselApi, CarouselContent, CarouselContext, CarouselContextProps, CarouselItem, CarouselNext, CarouselOptions (+5 more)

### Community 23 - "manifest.json"
Cohesion: 0.14
Nodes (13): auth, accepted_audiences, issuer, type, mcp, server, tools, path (+5 more)

### Community 24 - "DesignLibrary"
Cohesion: 0.20
Nodes (10): cloneCombo(), DesignLibrary(), apply(), createPalette(), openEditor(), removeCombo(), renderCard(), saveDraft() (+2 more)

### Community 25 - "brokeredPreviewStorage"
Cohesion: 0.24
Nodes (10): brokeredPreviewStorage(), newId(), readLocal(), request(), BrokerReply, BrokerRequest, BrokerRequestType, PreviewAuthStorage (+2 more)

### Community 26 - "20260211141112_47bc23af-2126-44a3-a284-273d3d96226b.sql"
Cohesion: 0.25
Nodes (10): on_auth_user_created, public.handle_new_user(), public.has_role(), public.profiles, public.update_updated_at_column(), public.user_roles, update_profiles_updated_at, public.theme_presets (+2 more)

### Community 27 - "class-variance-authority"
Cohesion: 0.22
Nodes (10): class-variance-authority, Alert, AlertDescription, AlertTitle, alertVariants, ToggleGroup, ToggleGroupContext, ToggleGroupItem (+2 more)

### Community 28 - "chart.tsx"
Cohesion: 0.27
Nodes (10): ChartConfig, ChartContainer, ChartContext, ChartContextProps, ChartLegendContent, ChartStyle(), ChartTooltipContent, getPayloadConfigFromPayload() (+2 more)

### Community 29 - "command.tsx"
Cohesion: 0.20
Nodes (10): Command, CommandDialog(), CommandDialogProps, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList (+2 more)

### Community 30 - "types.ts"
Cohesion: 0.18
Nodes (10): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+2 more)

### Community 31 - "compilerOptions"
Cohesion: 0.18
Nodes (10): compilerOptions, allowJs, noImplicitAny, noUnusedLocals, noUnusedParameters, paths, skipLibCheck, strictNullChecks (+2 more)

### Community 32 - "sheet.tsx"
Cohesion: 0.28
Nodes (8): SheetContent, SheetContentProps, SheetDescription, SheetFooter(), SheetHeader(), SheetOverlay, SheetTitle, sheetVariants

### Community 33 - "public.posts"
Cohesion: 0.32
Nodes (5): posts_is_notice_idx, public.comments, public.posts, update_posts_updated_at, public.increment_post_views()

### Community 34 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, build:dev, dev, lint, preview, test, test:watch

### Community 35 - "functions/mcp/index.ts"
Cohesion: 0.32
Nodes (3): adminClient(), insertLog(), withLogging()

### Community 36 - "drawer.tsx"
Cohesion: 0.29
Nodes (6): DrawerContent, DrawerDescription, DrawerFooter(), DrawerHeader(), DrawerOverlay, DrawerTitle

### Community 37 - "navigation-menu.tsx"
Cohesion: 0.32
Nodes (7): NavigationMenu, NavigationMenuContent, NavigationMenuIndicator, NavigationMenuList, NavigationMenuTrigger, navigationMenuTriggerStyle, NavigationMenuViewport

### Community 38 - "sonner.tsx"
Cohesion: 0.29
Nodes (6): next-themes@^0.3.0, sonner@^1.7.4, next-themes, sonner, Toaster(), ToasterProps

### Community 39 - "@vitejs/plugin-react-swc"
Cohesion: 0.33
Nodes (4): vite@^5.4.19, @vitejs/plugin-react-swc@^3.11.0, vite, @vitejs/plugin-react-swc

### Community 40 - "public.edge_request_logs"
Cohesion: 0.43
Nodes (5): edge_request_logs_created_at_idx, edge_request_logs_endpoint_idx, edge_request_logs_ip_idx, public.edge_request_logs, edge_request_logs_request_body_idx

### Community 41 - "themeHslToHex"
Cohesion: 0.60
Nodes (3): hexToThemeHsl(), isThemeHsl(), themeHslToHex()

### Community 42 - "20260211141558_f6a9cd53-881f-4244-80b2-be24309e19eb.sql"
Cohesion: 0.53
Nodes (5): public.gallery_artworks, public.gallery_categories, public.studio_content, update_gallery_artworks_updated_at, update_studio_content_updated_at

### Community 43 - "tailwindcss"
Cohesion: 0.40
Nodes (4): tailwindcss-animate@^1.0.7, tailwindcss@^3.4.17, tailwindcss, tailwindcss-animate

### Community 44 - "input-otp.tsx"
Cohesion: 0.40
Nodes (4): InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot

### Community 46 - "20260709060733_658a07ad-82e9-4526-b1fe-1ec23e6bb934.sql"
Cohesion: 0.83
Nodes (3): idx_mcp_tool_logs_created_at, idx_mcp_tool_logs_tool_name, public.mcp_tool_logs

## Knowledge Gaps
- **34 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `cn` to `toast`, `App.tsx`, `AdminEdgeLogs.tsx`, `sheet.tsx`, `drawer.tsx`, `navigation-menu.tsx`, `sidebar.tsx`, `hooks/use-toast.ts`, `AdminTheme.tsx`, `react`, `input-otp.tsx`, `carousel.tsx`, `DesignLibrary`, `class-variance-authority`, `chart.tsx`, `command.tsx`?**
  _High betweenness centrality (0.147) - this node is a cross-community bridge._
- **Should `toast` be split into smaller, more focused modules?**
  _Cohesion score 0.05736636245110821 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `toast`, `App.tsx`, `AdminEdgeLogs.tsx`, `cn`, `dependencies`, `sidebar.tsx`, `hooks/use-toast.ts`, `package.json`, `AdminTheme.tsx`, `useTheme.tsx`, `DesignLibrary.tsx`, `ParticleBackground.tsx`, `carousel.tsx`, `class-variance-authority`, `chart.tsx`, `command.tsx`, `sheet.tsx`, `drawer.tsx`, `navigation-menu.tsx`, `input-otp.tsx`?**
  _High betweenness centrality (0.118) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05349248452696728 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `App.tsx` to `toast`, `sheet.tsx`, `AdminEdgeLogs.tsx`, `cn`, `dependencies`, `sidebar.tsx`, `navigation-menu.tsx`, `hooks/use-toast.ts`, `package.json`, `AdminTheme.tsx`, `react`, `input-otp.tsx`, `DesignLibrary.tsx`, `carousel.tsx`, `command.tsx`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `AdminEdgeLogs.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06997408367271381 - nodes in this community are weakly interconnected._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.07020408163265306 - nodes in this community are weakly interconnected._