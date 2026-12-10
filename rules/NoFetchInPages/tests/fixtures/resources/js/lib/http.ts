import axios from 'axios';

export const getUsers = () => fetch('/api/users');
export const saveUser = (id: number) => axios.post('/api/users', { id });
