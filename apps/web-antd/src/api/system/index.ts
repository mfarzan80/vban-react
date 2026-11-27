import type { Recordable } from '@vben/types';
import type { MenuId } from '@vben/utils';

import { requestClient } from '#/api/request';

export namespace SystemApi {
  export interface Dept {
    [key: string]: any;
    children?: Dept[];
    id: string;
    name: string;
    remark?: string;
    status: 0 | 1;
  }

  export interface Role {
    [key: string]: any;
    id: string;
    name: string;
    permissions: MenuId[];
    remark?: string;
    status: 0 | 1;
  }

  export interface User {
    [key: string]: any;
    deptId: string;
    email?: string;
    gender: 1 | 2;
    id: string;
    mobile?: string;
    remark?: string;
    status: 0 | 1;
    userName: string;
  }

  export interface PageResult<T> {
    items: T[];
    total: number;
  }
}

/* بخش‌ها */
export const getDeptList = () => requestClient.get<SystemApi.Dept[]>('/system/dept/list');
export const createDept = (data: Omit<SystemApi.Dept, 'children' | 'id'>) => requestClient.post('/system/dept', data);
export const updateDept = (id: string, data: Partial<SystemApi.Dept>) => requestClient.put(`/system/dept/${id}`, data);
export const deleteDept = (id: string) => requestClient.delete(`/system/dept/${id}`);

/* نقش‌ها */
export const getRoleList = (params: Recordable<any>) =>
  requestClient.get<SystemApi.PageResult<SystemApi.Role>>('/system/role/list', { params });
export const createRole = (data: Omit<SystemApi.Role, 'id'>) => requestClient.post('/system/role', data);
export const updateRole = (id: string, data: Partial<SystemApi.Role>) => requestClient.put(`/system/role/${id}`, data);
export const deleteRole = (id: string) => requestClient.delete(`/system/role/${id}`);

/* کاربران */
export const getUserList = (params: Recordable<any>) =>
  requestClient.get<SystemApi.PageResult<SystemApi.User>>('/system/user/list', { params });
export const createUser = (data: Omit<SystemApi.User, 'id'>) => requestClient.post('/system/user', data);
export const updateUser = (id: string, data: Partial<SystemApi.User>) => requestClient.put(`/system/user/${id}`, data);
export const deleteUser = (id: string) => requestClient.delete(`/system/user/${id}`);
