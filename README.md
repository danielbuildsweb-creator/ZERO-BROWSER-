ZERO Browser

Browse Beyond Limits.

ZERO is a modern, mobile-first web browsing experience designed to bring essential browsing tools together in one unified interface.

Built with a focus on simplicity, privacy-conscious browsing, smooth navigation, and a polished mobile experience, ZERO combines search, website navigation, tab management, bookmarks, browsing history, and Telegram Mini App integration.

ZERO is designed to work as a standalone web application and as a Telegram Mini App.

⸻

Overview

Traditional mobile browsing experiences often require users to switch between different applications, manage multiple browsing sessions, and navigate through disconnected tools.

ZERO aims to simplify that experience.

With a carefully designed interface, ZERO provides a unified environment for accessing websites, managing browsing sessions, organizing frequently visited destinations, and navigating the web.

The project is built around a modular browser architecture that separates the user interface from the underlying browsing engine.

⸻

Features

1. Modern Browser Interface

* Minimal, dark-themed interface.
* Responsive mobile-first design.
* Smooth navigation and transitions.
* Custom browser toolbar.
* Search and URL input.
* Quick-access website shortcuts.
* Dynamic viewport handling.

2. Search and Website Navigation

* Search engine selection.
* Search query detection.
* Direct website URL navigation.
* Automatic HTTPS normalization.
* Support for popular search engines.
* Website navigation through an internal browser viewport.

3. Tab Management

* Create and manage multiple tabs.
* Switch between active browsing sessions.
* Standard and private tab support.
* Tab organization and navigation controls.

4. Privacy-Focused Browsing

* Private browsing session options.
* Separation of private and standard tabs.
* Privacy-conscious interface design.
* No claim of complete anonymity or guaranteed protection from website tracking.

Note: Private browsing does not automatically hide your IP address or prevent websites, internet providers, or network operators from identifying browsing activity.

5. Bookmarks and Browsing History

* Save favorite websites.
* Manage existing bookmarks.
* Track local browsing history.
* Organize frequently visited destinations.
* Persistent local application storage.

6. Quick Access

* Customizable website shortcuts.
* Add and remove favorite destinations.
* Quick navigation to frequently visited websites.
* Support for popular online platforms.

7. Telegram Mini App Integration

ZERO supports Telegram’s Mini App environment.

Integration includes:

* Telegram WebApp SDK.
* Native Telegram BackButton integration.
* Telegram haptic feedback.
* Safe-area and viewport handling.
* Telegram theme integration.
* Optional Telegram CloudStorage synchronization.

The existing application can launch directly inside Telegram without requiring users to open a separate browser.

8. Browser Compatibility

ZERO uses an internal web viewport for websites that permit iframe embedding.

Some websites restrict iframe embedding through security headers such as X-Frame-Options and Content-Security-Policy.

For these websites, ZERO displays a compatibility notice rather than bypassing their security restrictions.

Full native-browser functionality for restricted websites is not currently guaranteed.

⸻

Technology Stack

ZERO is developed using modern web technologies.

Technology	Purpose
React	User interface
TypeScript	Application logic and type safety
Vite	Development and production builds
CSS	Responsive interface and styling
IndexedDB	Local application data persistence
LocalStorage	Lightweight settings persistence
Telegram WebApp SDK	Telegram Mini App integration
Cloudflare	Hosting and deployment infrastructure
GitHub	Source control and collaboration

The project uses a modular architecture to separate application components, browser functionality, and platform-specific integrations.

⸻

Project Architecture

The project is organized into independent modules.

Main Application

src/App.tsx

Responsible for application state, screen navigation, and integration between the main application components.

Browser Engine

src/engine/browserEngine.ts

Contains the browser engine abstraction and environment capabilities.

The WebFoundationEngine provides the current web-based browsing foundation.

Browser Interface

src/components/BrowserView.tsx

Responsible for rendering the browser interface, navigation controls, and website viewport.

Telegram Integration

src/utils/telegram.ts

Contains Telegram Mini App helpers, environment detection, viewport synchronization, and Telegram-specific functionality.

Haptics

src/utils/haptics.ts

Provides haptic feedback with Telegram-native support and browser fallback behavior.

Storage

ZERO uses IndexedDB and LocalStorage for local application persistence.

Telegram CloudStorage can optionally provide synchronization for supported application settings and data.

⸻

Getting Started

Requirements

Before setting up ZERO, make sure you have:

* Node.js or Bun.
* Git.
* A GitHub account.
* A modern web browser.
* A Telegram account if you want to test Mini App integration.

1. Clone the Repository

git clone YOUR_REPOSITORY_URL

2. Enter the Project Directory

cd zero-browser

3. Install Dependencies

Using Bun:

bun install

Alternatively, using npm:

npm install

4. Start the Development Server

Using Bun:

bun run dev

Using npm:

npm run dev

5. Build for Production

Using Bun:

bun run build

Using npm:

npm run build

The production build is generated in the dist/ directory.

⸻

Telegram Mini App Setup

ZERO supports deployment as a Telegram Mini App.

To configure your own Telegram integration:

Step 1: Create a Telegram Bot

1. Open Telegram.
2. Search for @BotFather.
3. Send /newbot.
4. Follow the instructions.
5. Choose a bot name and username.
6. Securely store the generated bot token.

Never publish your bot token in the repository.

Step 2: Configure the Mini App

Configure the Mini App URL through BotFather.

The application must be accessible through a publicly available HTTPS URL.

Step 3: Configure the Bot Welcome Experience

If the optional bot backend is deployed, configure its webhook to handle Telegram updates.

The welcome experience can include:

* A custom welcome message.
* Welcome animation or video.
* An inline Open ZERO button.
* A persistent Mini App menu button.

Step 4: Test Inside Telegram

Open your bot and launch ZERO.

Verify:

* Application loading.
* Mobile viewport alignment.
* Search functionality.
* Website navigation.
* Tab management.
* Telegram BackButton.
* Haptic feedback.
* Bookmarks and settings persistence.

⸻

Cloudflare Deployment

ZERO can be deployed using Cloudflare infrastructure.

Deployment Process

1. Push the project to GitHub.
2. Open your Cloudflare dashboard.
3. Navigate to Workers & Pages.
4. Create or select your ZERO project.
5. Connect the GitHub repository if using Git integration.
6. Configure the production branch.
7. Configure the build settings.
8. Deploy the production build.

Example build configuration:

Build command:

bun run build

Build output directory:

dist

Use the deployment command and configuration appropriate to the Cloudflare project type.

For Git-integrated deployments, subsequent pushes to the configured production branch can trigger automatic builds and deployments.

⸻

Security and Privacy

ZERO is designed with privacy-conscious browsing in mind.

Important considerations:

* Never expose Telegram bot tokens in frontend code.
* Keep backend credentials in encrypted environment secrets.
* Do not commit private API keys.
* Respect website embedding and content security restrictions.
* Keep private browsing data separate from standard browsing sessions.
* Validate Telegram webhook requests on the server.
* Avoid storing sensitive authentication information unnecessarily.

ZERO does not currently guarantee complete anonymity, network-level privacy, or protection against all forms of online tracking.

⸻

Current Limitations

ZERO is an evolving project.

Some websites prevent embedding inside third-party applications.

When this happens, ZERO displays a compatibility screen.

Advanced features such as remote Chromium rendering, full cross-origin authentication, server-side browser sessions, and regional proxy infrastructure are not part of the current WebFoundationEngine implementation.

These capabilities may be explored in future development.

⸻

Roadmap

Potential future improvements include:

* Advanced browser engine integration.
* Improved website compatibility.
* Enhanced private browsing controls.
* Optional encrypted cloud synchronization.
* Advanced tab organization.
* Improved download management.
* Better media playback support.
* Advanced privacy and tracker controls.
* Expanded Telegram integration.
* Performance and accessibility improvements.

Roadmap items are subject to development priorities and technical feasibility.

⸻

Contributing

ZERO is an open-source project, and contributions are welcome.

If you want to contribute:

1. Fork the repository.
2. Create a new feature branch.
3. Implement your changes.
4. Test your changes.
5. Submit a pull request.

Please keep contributions focused, maintain existing architectural conventions, and avoid introducing unnecessary dependencies.

Reporting Issues

If you discover a bug or have a feature suggestion, open a GitHub Issue.

Include:

* A clear description of the issue.
* Steps to reproduce it.
* Expected behavior.
* Actual behavior.
* Device and browser information.
* Screenshots where necessary.

⸻

License

This project is open source.

The repository owner should select and add an appropriate open-source license before distributing the project under specific reuse, modification, and redistribution permissions.

See the repository’s LICENSE file once added.

⸻

Project Information

Project: ZERO Browser

Category: Web Browser / Telegram Mini App

Architecture: Modular Web Application

Platform: Web and Telegram

Repository: GitHub

Hosting: Cloudflare

Development Status: Active Development

⸻

ZERO

Browse Beyond Limits.

Built to make browsing simpler, more organized, and more accessible.
