export interface Employee {

  id: string | number;
  name?: string;
  email: string;
  role: string;
  // position?: string;
  teamIds?: string[];
}