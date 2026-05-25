export type Employee = {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Employee';
  createdAt: string;
  updatedAt: string;
  teamIds?: string[];
};