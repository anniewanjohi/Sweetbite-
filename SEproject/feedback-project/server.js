// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose'); // <-- FIX: Mongoose is now defined
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI; // Make sure your .env file is correct!

// Middleware
app.use(cors()); 
app.use(express.json());
// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public'))); 

// --- Mongoose Schema and Model ---
const feedbackSchema = new mongoose.Schema({
    name: { type: String, trim: true, default: 'Anonymous' },
    email: { type: String, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
    timestamp: { type: Date, default: Date.now }
});

const Feedback = mongoose.model('Feedback', feedbackSchema);

// --- API Endpoints ---

// POST: Store new feedback
app.post('/api/feedback', async (req, res) => {
    try {
        const { name, email, rating, comment } = req.body;
        
        if (!rating || !comment) {
            return res.status(400).json({ message: 'Rating and Comment are required.' });
        }

        const newFeedback = new Feedback({
            name: name || 'Anonymous', 
            email: email || undefined,
            rating: parseInt(rating, 10),
            comment
        });

        await newFeedback.save();
        res.status(201).json({ message: 'Feedback submitted successfully!' });
    } catch (error) {
        // If DB connection failed earlier, the save() call will throw an error here.
        console.error('Submission error:', error.message);
        res.status(500).json({ message: 'Server error: Submission failed. Check database connection.' });
    }
});

// GET: Retrieve all stored feedback
app.get('/api/feedback', async (req, res) => {
    try {
        const feedbackList = await Feedback.find().sort({ timestamp: -1 }); 
        res.json(feedbackList);
    } catch (error) {
        console.error('Retrieval error:', error.message);
        res.status(500).json({ message: 'Server error when retrieving feedback.' });
    }
});


// --- Database Connection and Server Start ---

// 1. Attempt to connect to MongoDB in the background
mongoose.connect(MONGO_URI)
    .then(() => {
        console.log('MongoDB connected successfully.');
    })
    .catch(err => {
        // Log the error but DO NOT exit the process. Server will run anyway.
        console.error('⚠️ WARNING: MongoDB connection failed. Submissions will fail.', err.message);
    });

// 2. Start the Express server IMMEDIATELY, regardless of DB status.
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Open http://localhost:${PORT}/ to view the form.`);
});