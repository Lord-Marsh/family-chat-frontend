import request from '../../utils/request';

export interface CreateUserPayload {
  username: string;
  password: string;
  displayName: string;
  email: string;
  userType: 'a' | 'sa';
  phone?: string;
  upiId?: string;
}

export interface UpdateUserPayload {
  displayName?: string;
  email?: string;
  userType?: 'a' | 'sa';
  phone?: string;
  upiId?: string;
  password?: string;
}

export const getUsers = () => request.get('/users');
export const createUser = (data: CreateUserPayload) => request.post('/users', { data });
export const updateUser = (userId: string, data: UpdateUserPayload) => request.put(`/users/${userId}`, { data });
export const deleteUser = (userId: string) => request.delete(`/users/${userId}`);
