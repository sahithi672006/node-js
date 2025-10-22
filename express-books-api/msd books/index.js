const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());

const FILE_PATH = path.join(__dirname, 'books.json');

// Helper function to read books from file
function readBooks() {
  try {
    const data = fs.readFileSync(FILE_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    // If file doesn't exist or is corrupted, return empty array
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

// Helper function to write books to file
function writeBooks(books) {
  fs.writeFileSync(FILE_PATH, JSON.stringify(books, null, 2));
}

// GET /books - get all books
app.get('/books', (req, res) => {
  try {
    const books = readBooks();
    res.json(books);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read books' });
  }
});

// GET /books/available - get books with available=true
app.get('/books/available', (req, res) => {
  try {
    const books = readBooks();
    const availableBooks = books.filter(book => book.available === true);
    res.json(availableBooks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read books' });
  }
});

// POST /books - add a new book with auto-increment id
app.post('/books', (req, res) => {
  const { title, author, available } = req.body;
  if (typeof title !== 'string' || typeof author !== 'string' || typeof available !== 'boolean') {
    return res.status(400).json({ error: 'Invalid book data' });
  }

  try {
    const books = readBooks();
    const newId = books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1;

    const newBook = { id: newId, title, author, available };
    books.push(newBook);
    writeBooks(books);

    res.status(201).json(newBook);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save new book' });
  }
});

// PUT /books/:id - update book by id
app.put('/books/:id', (req, res) => {
  const bookId = parseInt(req.params.id);
  if (isNaN(bookId)) return res.status(400).json({ error: 'Invalid book ID' });

  const { title, author, available } = req.body;

  try {
    const books = readBooks();
    const bookIndex = books.findIndex(b => b.id === bookId);

    if (bookIndex === -1) return res.status(404).json({ error: 'Book not found' });

    // Update only provided fields
    if (title !== undefined) {
      if (typeof title !== 'string') return res.status(400).json({ error: 'Invalid title' });
      books[bookIndex].title = title;
    }
    if (author !== undefined) {
      if (typeof author !== 'string') return res.status(400).json({ error: 'Invalid author' });
      books[bookIndex].author = author;
    }
    if (available !== undefined) {
      if (typeof available !== 'boolean') return res.status(400).json({ error: 'Invalid available flag' });
      books[bookIndex].available = available;
    }

    writeBooks(books);
    res.json(books[bookIndex]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update book' });
  }
});

// DELETE /books/:id - delete book by id
app.delete('/books/:id', (req, res) => {
  const bookId = parseInt(req.params.id);
  if (isNaN(bookId)) return res.status(400).json({ error: 'Invalid book ID' });

  try {
    let books = readBooks();
    const initialLength = books.length;
    books = books.filter(b => b.id !== bookId);

    if (books.length === initialLength) return res.status(404).json({ error: 'Book not found' });

    writeBooks(books);
    res.json({ message: 'Book deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete book' });
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Books API running on port ${PORT}`);
});
