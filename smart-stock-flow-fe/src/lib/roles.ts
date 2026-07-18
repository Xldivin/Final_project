export const ROLES = {
  ADMIN: 1,
  MANAGER: 2,
  SUPPLIER: 3,
} as const;

export type RoleId = typeof ROLES[keyof typeof ROLES];

export const roleHome: Record<RoleId, string> = {
  [ROLES.ADMIN]: "/dashboard",
  [ROLES.MANAGER]: "/dashboard",
  [ROLES.SUPPLIER]: "/suppliers",
};

export const getRoleHome = (roleId?: number | null) => {
  return roleHome[roleId as RoleId] || "/";
};

export const canAccessRole = (roleId: number | undefined, allowedRoles?: RoleId[]) => {
  if (!allowedRoles || allowedRoles.length === 0) {
    return true;
  }

  return roleId ? allowedRoles.includes(roleId as RoleId) : false;
};
