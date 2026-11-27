// Site-wide settings. The project code lives in ONE GitHub repo (fde-projects), one
// folder per project; the site itself lives in fde-academy.
// Override the owner with NEXT_PUBLIC_GITHUB_OWNER (e.g. for a fork); "" hides GitHub links.
export const siteConfig = {
  name: "FDE Academy",
  tagline: "12 Forward Deployed Engineer projects, explained like you're five and built like you're senior.",
  githubOwner: process.env.NEXT_PUBLIC_GITHUB_OWNER ?? "VITCS",
  siteRepo: "fde-academy",
  projectsRepo: "fde-projects",
};

const base = siteConfig.githubOwner ? `https://github.com/${siteConfig.githubOwner}` : null;

/** Link to one project's folder inside the fde-projects repo. */
export const repoUrl = (repo: string) => (base ? `${base}/${siteConfig.projectsRepo}/tree/main/${repo}` : null);

/** `git clone` URL for all projects. */
export const cloneUrl = base ? `${base}/${siteConfig.projectsRepo}.git` : null;
