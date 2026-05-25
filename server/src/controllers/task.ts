import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
// import { Position } from 'monaco-editor';

const prisma = new PrismaClient();

export const getEmployees = async (req: Request, res: Response) => {
  try {
    const employees = await prisma.employee.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        position: true,
      },
    });
    console.log('returning the list of employees');
    res.status(200).json({ employees });
  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching employees', error: error.message });
  }
};

export const assignTask = async (req: Request, res: Response) => {
  const { employeeId, priority, description, assignedBy } = req.body;

  if (!employeeId || !priority || !description) {
    return res.status(400).json({ message: 'Employee ID, priority, and description are required' });
  }

  try {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const task = await prisma.task.create({
      data: {
        employeeId,
        employeeEmail: employee.email,
        priority,
        description,
        assignedAt: new Date(),
        assignedBy: assignedBy
      },
    });

    res.status(201).json(task);
  } catch (error: any) {
    res.status(500).json({ message: 'Error assigning task', error: error.message });
  }
};

export const getTasks = async (req: Request, res: Response) => {
  const user = (req as any).user;

  try {
    const tasks = await prisma.task.findMany({
      where: {
        employeeId: user.id,
      },
    });
    res.status(200).json(tasks);
  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching tasks', error: error.message });
  }
};

export const submitTaskResponse = async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { taskId, acknowledgmentNotes, estimatedTimeToComplete } = req.body;

  if (!taskId) {
    return res.status(400).json({ message: 'Task ID is required' });
  }

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.employeeId !== user.id) {
      return res.status(403).json({ message: 'You are not authorized to respond to this task' });
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        acknowledgmentNotes,
        estimatedTimeToComplete,
      },
    });

    res.status(200).json(updatedTask);
  } catch (error: any) {
    res.status(500).json({ message: 'Error submitting task response', error: error.message });
  }
};

export const getAllTasks = async (req: Request, res: Response) => {
  try {
    const tasks = await prisma.task.findMany({
      include: {
        employee: {
          select: { email: true, name: true },
        },
      },
    });
    return res.status(200).json(tasks);
  } catch (error: any) {
    console.error('Error fetching tasks:', error);
    return res.status(500).json({ message: 'Error fetching tasks', error: error.message });
  }
};

export const updateTask = async (req: Request, res: Response) => {
  console.log('patch update task', req.body)
  try {
    const { id } = req.params;
    console.log(id)
    const { priority, description, status,acknowledgmentNotes } = req.body;

    if (!priority && !description && !status && !acknowledgmentNotes) {
      return res.status(400).json({ message: 'At least one field (priority or description) is required to update' });
    }

    const task = await prisma.task.findUnique({
      where: { id },
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const updatedTask = await prisma.task.update({
      where: { id },
      data: {
        priority: priority || task.priority,
        description: description || task.description,
        status: status || task.status,
        acknowledgmentNotes: acknowledgmentNotes || task.acknowledgmentNotes,
      },
    });

    return res.status(200).json({ message: 'Task updated successfully', task: updatedTask });
  } catch (error: any) {
    console.error('Error updating task:', error);
    return res.status(500).json({ message: 'Error updating task', error: error.message });
  }
};

export const updateTaskStatus = async (req: Request, res: Response) => {

  const user = (req as any).user;
  const { taskId, status } = req.body;
  if (!taskId || !status) {
    return res.status(400).json({ message: 'Task ID and status are required' });
  }

  const validStatuses = ['Pending', 'Working', 'Completed'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid status. Use Pending, Working, or Completed' });
  }

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.employeeId !== user.id) {
      return res.status(403).json({ message: 'You are not authorized to update this task status' });
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: { status },
    });

    return res.status(200).json({ message: 'Task status updated successfully', task: updatedTask });
  } catch (error: any) {
    console.error('Error updating task status:', error);
    return res.status(500).json({ message: 'Error updating task status', error: error.message });
  }
};

export const deleteTask = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findUnique({
      where: { id },
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await prisma.task.delete({
      where: { id },
    });

    return res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting task:', error);
    return res.status(500).json({ message: 'Error deleting task', error: error.message });
  }
};