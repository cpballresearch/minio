# UI redesign checklist

Goal: move every screen from mds to Tailwind CSS 3 and the components in `src/components/ui`.
Status: done. All pages are redesigned, mds is removed, and the build was deployed and tested on the real local server on 2026-12-18.

## Design direction

Quiet admin look: light gray page, white panels, thin borders, brand blue for the main action. Red is only for delete and errors. Status always has text, never color alone.

- Tokens are CSS variables in `src/theme.css`, for light (`:root`) and dark (`.dark`). `tailwind.config.js` maps them to class names. Do not write color values in components.
- `StyleHandler` sets the `dark` class from the app's own switch.
- Preflight is on.
- Brand: CPB S3. The logo comes from `src/common/Brand.tsx` (`full` or `mark`), never as text.
- Blue `#1e7ea8` is for actions, selection and focus. Blue text uses the darker step `--primary-text`. Green `#8cc63f` and yellow `#f2d94e` are for marks only, never for text, icons or borders on a light surface.
- Circuit traces (`src/common/Circuit.tsx`) are only for login and empty states, never behind tables or lists. Motion that runs longer than 5 seconds needs a pause button.
- Fonts: Inter for text, Exo 2 for `h1`, `h2` and the wordmark. Icons: lucide. Radius 8 px, dialogs 12 px. Controls are 40 px high, 44 px on touch screens.
- Below 1024 px, tables become cards.

## Routes

- [x] `/login`
- [x] `/logout` (signs out, then goes to login)
- [x] `/browser` (opens the first bucket, or the no buckets state)
- [x] `/browser/:bucketName/*` (file browser; also the public view without login)
- [x] `/buckets` (admins only)
- [x] `/identity/users` (admins only, sample)
- [x] `/license`
- [x] any other path goes to the first allowed page

## Screens and parts, with the mds parts each one used at the start

### 1. Users and Buckets

- [x] Bucket access dialog, public access: `screens/Console/Buckets/BucketAccessModal.tsx` (Box, Button, InformativeMessage, ModalBox, RadioGroup, UsersIcon)
- [x] Buckets page: `screens/Console/Buckets/Buckets.tsx` (AddIcon, Box, Button, DataTable, InformativeMessage, PageLayout, UsersIcon)
- [x] Create bucket dialog: `screens/Console/Buckets/ListBuckets/AddBucket/AddBucketModal.tsx` (Box, Button, FormLayout, Grid, ProgressBar)
- [x] Delete bucket dialog (type the name): `screens/Console/Buckets/ListBuckets/DeleteBucketModal.tsx` (Box, ConfirmDeleteIcon, InformativeMessage, InputBox)
- [x] None, View, Edit per bucket (also used by the bucket access dialog): `screens/Console/Users/BucketAccessList.tsx` (Box, RadioGroup)
- [x] Create and edit user dialog: `screens/Console/Users/UserModal.tsx` (Box, Button, InformativeMessage, InputBox, ModalBox, RadioGroup, Switch, UsersIcon)
- [x] Users page: list, loading, empty and error states, delete dialog: `screens/Console/Users/Users.tsx` (AddIcon, Box, Button, ConfirmDeleteIcon, DataTable, InformativeMessage, PageLayout)

### 2. App frame

- [x] Command bar (Ctrl+K): `screens/Console/CommandBar.tsx` (Box, MenuExpandedIcon)
- [x] Dark mode switch: `screens/Console/Common/DarkModeActivator/DarkModeActivator.tsx` (Button, DarkModeIcon, LightModeIcon)
- [x] Error message: `screens/Console/Common/MainError/MainError.tsx` (Snackbar)
- [x] Page header: `screens/Console/Common/PageHeaderWrapper/PageHeaderWrapper.tsx` (PageHeader)
- [x] Frame, routes, top progress bar, success message: `screens/Console/Console.tsx` (MainContainer, ProgressBar, Snackbar)
- [x] Help menu: Documentation, Video, Blog tabs: `screens/Console/HelpMenu.tsx` (AlertCloseIcon, Box, Button, HelpIcon, HelpIconFilled, IconButton, MinIOTierIcon, TabItemProps, Tabs; styled-components)
- [x] `screens/Console/kbar-actions.tsx` (BucketsIcon)
- [x] Sidebar bucket filter: `screens/Console/Menu/Listing/BucketFiltering.tsx` (Box, InputBox, MenuItem, SearchIcon; styled-components) - file removed or renamed
- [x] Sidebar bucket row: `screens/Console/Menu/Listing/BucketListItem.tsx` (BucketsIcon, MenuItem) - file removed or renamed
- [x] Sidebar bucket list: `screens/Console/Menu/Listing/BucketsListing.tsx` (Box, BucketsIcon, HelpBox, MenuDivider, MenuSectionHeader; styled-components)
- [x] Sidebar, also collapsed: `screens/Console/Menu/MenuWrapper.tsx` (AddIcon, BucketsIcon, DocumentationIcon, LicenseIcon, Menu, MenuItem, UsersIcon)
- [x] `screens/Console/ConsoleKBar.tsx` (no mds)
- [x] `screens/Console/HelpItem.tsx` (no mds)

### 3. Login and logout

- [x] Login page: `screens/LoginPage/Login.tsx` (Box, Button, Loader, LoginWrapper, RefreshIcon)
- [x] Login form: `screens/LoginPage/StrategyForm.tsx` (Button, Grid, InputBox, LockFilledIcon, ProgressBar, UserFilledIcon; styled-components)
- [x] `screens/LogoutPage/LogoutPage.tsx` (no mds)

### 4. File browser

- [x] New folder dialog: `screens/Console/Buckets/ListBuckets/Objects/ListObjects/CreatePathModal.tsx` (Button, CreateNewPathIcon, InputBox, Grid, FormLayout, Box)
- [x] Delete selected files dialog: `screens/Console/Buckets/ListBuckets/Objects/ListObjects/DeleteMultipleObjects.tsx` (ConfirmDeleteIcon, Switch)
- [x] `screens/Console/Buckets/ListBuckets/Objects/ListObjects/IconWithLabel.tsx` (Box) - file removed or renamed
- [x] File browser page, multi-select actions, drop area, show deleted: `screens/Console/Buckets/ListBuckets/Objects/ListObjects/ListObjects.tsx` (AccessRuleIcon, ActionsList, Badge, Box, BucketsIcon, Button, Checkbox, DeleteIcon, DownloadIcon, Grid, HistoryIcon, PageLayout, PreviewIcon, RefreshIcon, ScreenTitle, ShareIcon)
- [x] File list (virtualized, up to thousands of rows): `screens/Console/Buckets/ListBuckets/Objects/ListObjects/ListObjectsTable.tsx` (DataTable, ItemActions)
- [x] Rewind dialog: `screens/Console/Buckets/ListBuckets/Objects/ListObjects/RewindEnable.tsx` (Button, DateTimeInput, FormLayout, Grid, ProgressBar, Switch)
- [x] `screens/Console/Buckets/ListBuckets/Objects/ListObjects/utils.tsx` (FileBookIcon, FileCodeIcon, FileConfigIcon, FileDbIcon, FileFontIcon, FileImageIcon, FileLockIcon, FileMissingIcon, FileMusicIcon, FileNonType, FilePdfIcon, FilePptIcon, FileTxtIcon, FileVideoIcon, FileXlsIcon, FileZipIcon, FolderBrowserIcon)
- [x] Upload menu: file, folder: `screens/Console/Buckets/ListBuckets/UploadFilesButton.tsx` (Button, DropdownSelector, UploadFolderIcon, UploadIcon; styled-components)
- [x] Filter field: `screens/Console/Common/SearchBox.tsx` (InputBox, SearchIcon; styled-components)
- [x] Breadcrumbs, copy path, new folder button: `screens/Console/ObjectBrowser/BrowserBreadcrumbs.tsx` (Button, CopyIcon, NewPathIcon, Tooltip, Breadcrumbs, Box; styled-components)
- [x] Browser start page, no buckets state: `screens/Console/ObjectBrowser/OBBrowserMain.tsx` (ActionLink, BucketsIcon, Grid, HelpBox, PageLayout, ProgressBar)
- [x] File browser header and filter: `screens/Console/ObjectBrowser/OBHeader.tsx` (Grid)
- [x] `screens/Console/ObjectBrowser/FilterObjectsSB.tsx` (no mds)

### 5. File details

- [x] Delete old versions dialog: `screens/Console/Buckets/ListBuckets/Objects/ListObjects/DeleteNonCurrent.tsx` (ConfirmDeleteIcon, Switch, Grid, InputBox)
- [x] Delete file dialog, all versions, governance bypass: `screens/Console/Buckets/ListBuckets/Objects/ListObjects/DeleteObject.tsx` (ConfirmDeleteIcon, Switch)
- [x] Details side panel: `screens/Console/Buckets/ListBuckets/Objects/ListObjects/DetailsListPanel.tsx` (Box, Button, ClosePanelIcon)
- [x] File details: actions, info, tags, legal hold, retention, metadata: `screens/Console/Buckets/ListBuckets/Objects/ListObjects/ObjectDetailPanel.tsx` (ActionsList, Box, Button, DeleteIcon, DownloadIcon, Grid, Loader, MetadataIcon, ObjectInfoIcon, PreviewIcon, ShareIcon, SimpleHeader, TagsIcon, VersionsIcon)
- [x] Delete selected versions dialog: `screens/Console/Buckets/ListBuckets/Objects/ObjectDetails/DeleteSelectedVersions.tsx` (ConfirmDeleteIcon, Switch)
- [x] Version row: `screens/Console/Buckets/ListBuckets/Objects/ObjectDetails/FileVersionItem.tsx` (DownloadIcon, PreviewIcon, RecoverIcon, ShareIcon, IconButton, Tooltip, Grid, Checkbox; styled-components)
- [x] `screens/Console/Buckets/ListBuckets/Objects/ObjectDetails/ObjectMetaData.tsx` (Box) - file removed or renamed
- [x] Restore version dialog: `screens/Console/Buckets/ListBuckets/Objects/ObjectDetails/RestoreFileVersion.tsx` (Box, RecoverIcon)
- [x] Share dialog: `screens/Console/Buckets/ListBuckets/Objects/ObjectDetails/ShareFile.tsx` (Button, CopyIcon, ReadBox, ShareIcon, Grid, ProgressBar, Tooltip)
- [x] Tags dialog: `screens/Console/Buckets/ListBuckets/Objects/ObjectDetails/TagsModal.tsx` (AddNewTagIcon, Button, DisabledIcon, EditTagIcon, InputBox, SectionTitle, Box, Grid, Tag, FormLayout; styled-components)
- [x] Versions list: sort, select, delete: `screens/Console/Buckets/ListBuckets/Objects/ObjectDetails/VersionsNavigator.tsx` (breakPoints, Button, DeleteIcon, DeleteNonCurrentIcon, Grid, ProgressBar, ScreenTitle, Select, SelectMultipleIcon, VersionsIcon)
- [x] Image, video, audio preview: `screens/Console/Buckets/ListBuckets/Objects/Preview/PreviewFileContent.tsx` (ProgressBar, Grid, Box, InformativeMessage)
- [x] Preview dialog: `screens/Console/Buckets/ListBuckets/Objects/Preview/PreviewFileModal.tsx` (ObjectPreviewIcon)
- [x] PDF preview: `screens/Console/Buckets/ListBuckets/Objects/Preview/PreviewPDF.tsx` (Box, Button, InformativeMessage)
- [x] Days, hours, minutes for a share link: `screens/Console/Common/FormComponents/DaysSelector/DaysSelector.tsx` (Box, InputBox, InputLabel, LinkIcon)
- [x] Long file name download dialog: `screens/Console/ObjectBrowser/RenameLongFilename.tsx` (Button, EditIcon, FormLayout, Grid, InputBox, Switch)

### 6. Upload and download manager

- [x] One download or upload: `screens/Console/Common/ObjectManager/ObjectHandled.tsx` (Box, CancelledIcon, DisabledIcon, DownloadStatIcon, EnabledIcon, UploadStatIcon, Tooltip; styled-components)
- [x] Downloads and uploads panel: `screens/Console/Common/ObjectManager/ObjectManager.tsx` (Box, RemoveAllIcon, IconButton, Tooltip)
- [x] Panel button in the header: `screens/Console/Common/ObjectManager/ObjectManagerButton.tsx` (Button, CircleIcon, ObjectManagerIcon; styled-components)
- [x] `screens/Console/Common/ProgressBarWrapper/ProgressBarWrapper.tsx` (ProgressBar, ProgressBarProps) - file removed or renamed

### 7. License, not found and the rest

- [x] `common/Copyright.tsx` (Box)
- [x] `common/LoadingComponent.tsx` (Loader, Grid)
- [x] `common/MoreLink.tsx` (ArrowIcon, Box)
- [x] `config.ts` (ApplicationLogoProps) - file removed or renamed
- [x] Public bucket view without login: `screens/AnonymousAccess/AnonymousAccess.tsx` (ApplicationLogo, Button)
- [x] `screens/Console/Common/Components/AutoColorIcon.tsx` (Grid, ThemedLogo) - file removed or renamed
- [x] Old confirm dialog, remove when unused: `screens/Console/Common/ModalWrapper/ConfirmDialog.tsx` (Box, Button, ModalBox) - file removed or renamed
- [x] Old dialog, remove when unused: `screens/Console/Common/ModalWrapper/ModalWrapper.tsx` (ModalBox, Snackbar; styled-components) - file removed or renamed
- [x] Old tooltip, remove when unused: `screens/Console/Common/TooltipWrapper/TooltipWrapper.tsx` (Tooltip) - file removed or renamed
- [x] License page: `screens/Console/License/License.tsx` (PageLayout)
- [x] License notice with Acknowledge button: `screens/Console/License/LicenseConsentModal.tsx` (AGPLV3DarkLogo, Box, Button, InformativeMessage; styled-components)
- [x] License questions: `screens/Console/License/LicenseFAQ.tsx` (styled-components)
- [x] Plan comparison: `screens/Console/License/LicensePlans.tsx` (Box, Button; styled-components)
- [x] `screens/Console/License/utils.tsx` (ApplicationLogo) - file removed or renamed
- [x] Not found page: `screens/NotFoundPage.tsx` (PageLayout, Box)
- [x] Theme setup; keep custom colors (overrideStyles) working: `StyleHandler.tsx` (GlobalStyles, ThemeHandler; styled-components)

## Shared components in `src/components/ui`

- [x] button, icon button, input, radio group, switch, table, dialog, confirm dialog, tooltip, badge, alert (error message), empty state, loading skeleton
- [x] select, checkbox, dropdown menu, tabs, toast, progress

## Problems found in the old UI

- [x] Phone: new folder, tags and rewind dialogs are cut off on the right.
- [x] Phone: help menu and downloads panel are cut off on the left.
- [x] Phone: license plans are off screen.
- [x] Command bar is white in dark mode.
- [x] Selecting a folder asks the server for file metadata, which returns error 500.

## Settings pages added later

- [x] Bucket settings: `screens/Console/Buckets/BucketSettings.tsx` (versions, storage limit, cleanup, file locking, encryption, notifications, copies)
- [x] Server settings: `screens/Console/Settings/ServerSettings.tsx` (monitoring, connected apps, company login, audit logs, encryption, FTP and SFTP)
- [x] OpenID sign in: `screens/LoginPage/OAuthCallback.tsx`

The key system for encryption, FTP and SFTP can only be turned on when the server starts. The pages show their state and what to set.

## Not tested

- Retention and legal hold on a bucket with object lock.
- Folder upload and drag and drop.
- The old automated tests in `e2e` and `tests` were not run or updated.
