// Site-wide settings. Set `githubOwner` to your GitHub username (or org) after
// you push each project's repo, and the "Clone from GitHub" buttons light up.
export const siteConfig = {
  name: "FDE Academy",
  tagline: "12 Forward Deployed Engineer projects, explained like you're five and built like you're senior.",
  githubOwner: process.env.NEXT_PUBLIC_GITHUB_OWNER ?? "",
  siteRepo: "fde-academy",
};

export const repoUrl = (repo: string) =>
  siteConfig.githubOwner ? `https://github.com/${siteConfig.githubOwner}/${repo}` : null;
