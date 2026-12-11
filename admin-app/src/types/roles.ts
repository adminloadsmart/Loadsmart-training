export type RoleScope = 'platform' | 'organization';

export type Role = {
  id: string;
  name: string;
  scope: RoleScope;
  createdAt: string;
  updatedAt: string;
};

export type RoleListQueryArgs = {
  scope?: RoleScope;
};
