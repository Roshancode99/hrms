// src/components/Notes.tsx
import { useState, useEffect } from 'react';
import {  useSelector } from 'react-redux';
import type { AppRootState } from '../redux/store';
import api from '../services/api';

interface Note {
	id: string;
	title: string;
	content: string;
	createdAt: string;
	updatedAt: string;
}

const Notes = () => {

	const user = useSelector((state: AppRootState) => state.auth.user);
	const [notes, setNotes] = useState<Note[]>([]);
	const [newNote, setNewNote] = useState({ title: '', content: '' });
	const [editingNote, setEditingNote] = useState<Note | null>(null);

	useEffect(() => {
		fetchNotes();
	}, []);

	const fetchNotes = async () => {
		try {
			const response = await api.get('/api/notes');
			setNotes(response.data);
		} catch (err) {
			console.error('Failed to fetch notes:', err);
		}
	};

	const handleCreate = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			const response = await api.post('/api/notes', {
				...newNote,
				userId: user?.id,
			});
			setNotes([...notes, response.data]);
			setNewNote({ title: '', content: '' });
		} catch (err) {
			console.error('Failed to create note:', err);
		}
	};

	const handleEdit = (note: Note) => {
		setEditingNote(note);
	};

	const handleUpdate = async (e: React.FormEvent) => {
		e.preventDefault();
		if (editingNote) {
			try {
				const response = await api.put(`/api/notes/${editingNote.id}`, {
					...editingNote,
				});
				setNotes(
					notes.map((n) => (n.id === editingNote.id ? response.data : n))
				);
				setEditingNote(null);
			} catch (err) {
				console.error('Failed to update note:', err);
			}
		}
	};

	const handleDelete = async (id: string) => {
		try {
			await api.delete(`/api/notes/${id}`);
			setNotes(notes.filter((n) => n.id !== id));
		} catch (err) {
			console.error('Failed to delete note:', err);
		}
	};

	return (
		<div className='p-6'>
			<h2 className='text-2xl font-semibold mb-4'>Notes</h2>
			<form
				onSubmit={handleCreate}
				className='mb-6'
			>
				<input
					type='text'
					value={newNote.title}
					onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
					placeholder='Title'
					className='border p-2 mr-2'
				/>
				<textarea
					value={newNote.content}
					onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
					placeholder='Content'
					className='border p-2 w-full mb-2'
				/>
				<button
					type='submit'
					className='bg-blue-600 text-white p-2 rounded'
				>
					Add Note
				</button>
			</form>
			{notes.map((note) => (
				<div
					key={note.id}
					className='border p-4 mb-2 rounded'
				>
					<h3 className='font-medium'>{note.title}</h3>
					<p>{note.content}</p>
					<p className='text-sm text-gray-500'>
						Created: {new Date(note.createdAt).toLocaleDateString()}
					</p>
					<button
						onClick={() => handleEdit(note)}
						className='bg-yellow-500 text-white p-1 rounded mr-2'
					>
						Edit
					</button>
					<button
						onClick={() => handleDelete(note.id)}
						className='bg-red-500 text-white p-1 rounded'
					>
						Delete
					</button>
					{editingNote?.id === note.id && (
						<form
							onSubmit={handleUpdate}
							className='mt-2'
						>
							<input
								type='text'
								value={editingNote.title}
								onChange={(e) =>
									setEditingNote({ ...editingNote, title: e.target.value })
								}
								className='border p-2 mr-2'
							/>
							<textarea
								value={editingNote.content}
								onChange={(e) =>
									setEditingNote({ ...editingNote, content: e.target.value })
								}
								className='border p-2 w-full mb-2'
							/>
							<button
								type='submit'
								className='bg-green-500 text-white p-2 rounded'
							>
								Save
							</button>
							<button
								onClick={() => setEditingNote(null)}
								className='bg-gray-500 text-white p-2 rounded ml-2'
							>
								Cancel
							</button>
						</form>
					)}
				</div>
			))}
		</div>
	);
};

export default Notes;
