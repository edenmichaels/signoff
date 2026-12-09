export const ROLES = ["owner", "office", "designer", "installer"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  office: "Office",
  designer: "Designer",
  installer: "Installer",
};

export const ROLE_HELP: Record<Role, string> = {
  owner: "Everything, including settings and users",
  office: "Jobs, customers, quotes and orders",
  designer: "Proofs",
  installer: "Only jobs assigned to them",
};

export const can = {
  manageShop: (r: Role) => r === "owner",
  manageCustomers: (r: Role) => r === "owner" || r === "office",
  createJobs: (r: Role) => r === "owner" || r === "office",
  seeAllJobs: (r: Role) => r !== "installer",
  editProofs: (r: Role) => r !== "installer",
  seeMaterials: (r: Role) => r !== "installer",
  manageMaterials: (r: Role) => r === "owner" || r === "office",
  manageQuotes: (r: Role) => r === "owner" || r === "office",
};
