import type {
	ExpressiveCodeConfig,
	LicenseConfig,
	NavBarConfig,
	ProfileConfig,
	SiteConfig,
} from "./types/config";

export const siteConfig: SiteConfig = {
	title: "LaoJun",
	subtitle: "技术笔记与数字实验",
	lang: "zh_CN", // Language code, e.g. 'en', 'zh_CN', 'ja', etc.
	themeColor: {
		hue: 250, // Default hue for the theme color, from 0 to 360. e.g. red: 0, teal: 200, cyan: 250, pink: 345
		fixed: false, // Hide the theme color picker for visitors
	},
	banner: {
		enable: false,
		src: "assets/images/demo-banner.png", // Relative to the /src directory. Relative to the /public directory if it starts with '/'
		position: "center", // Equivalent to object-position, only supports 'top', 'center', 'bottom'. 'center' by default
		credit: {
			enable: false, // Display the credit text of the banner image
			text: "", // Credit text to be displayed
			url: "", // (Optional) URL link to the original artwork or artist's page
		},
	},
	toc: {
		enable: true, // Display the table of contents on the right side of the post
		depth: 2, // Maximum heading depth to show in the table, from 1 to 3
	},
	favicon: [
		// Leave this array empty to use the default favicon
		// {
		//   src: '/favicon/icon.png',    // Path of the favicon, relative to the /public directory
		//   theme: 'light',              // (Optional) Either 'light' or 'dark', set only if you have different favicons for light and dark mode
		//   sizes: '32x32',              // (Optional) Size of the favicon, set only if you have favicons of different sizes
		// }
	],
};

export const siteLinks = [
	{ name: "首页", url: "/", standalone: true },
	{ name: "文章", url: "/blog/" },
	{ name: "实验室", url: "/lab/", standalone: true },
	{ name: "作品", url: "/projects/", standalone: true },
	{ name: "归档", url: "/archive/" },
	{ name: "关于", url: "/about/" },
];
export const github = "https://github.com/eatLaoJun";
export const navBarConfig: NavBarConfig = {
	links: [...siteLinks, { name: "GitHub", url: github, external: true }],
};

export const profileConfig: ProfileConfig = {
	avatar: "assets/images/ronaldo-avatar.webp",
	name: siteConfig.title,
	bio: "写技术笔记，做交互实验，也聊足球和电影。",
	links: [
		{
			name: "GitHub",
			icon: "fa6-brands:github",
			url: github,
		},
	],
};

export const licenseConfig: LicenseConfig = {
	enable: true,
	name: "CC BY-NC-SA 4.0",
	url: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
};

export const expressiveCodeConfig: ExpressiveCodeConfig = {
	// Note: Some styles (such as background color) are being overridden, see the astro.config.mjs file.
	// Please select a dark theme, as this blog theme currently only supports dark background color
	theme: "github-dark",
};
