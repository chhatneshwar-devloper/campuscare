import Complaint from '../models/Complaint.js';
import { ACTIVE_STATUSES } from '../constants/domain.js';
import {
  categorizeComplaintAI,
  runComplaintAssistant,
  summarizeComplaintAI,
} from '../services/aiService.js';
import { computeComplaintSimilarity } from '../utils/similarity.js';

export async function complaintAssistant(req, res, next) {
  try {
    const { prompt, language = 'en', consent = false } = req.body;
    if (!prompt || prompt.trim().length < 5) {
      return res.status(400).json({ message: 'Please describe your issue (at least 5 characters).' });
    }
    const result = await runComplaintAssistant({ prompt, language, consent });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function categorizeComplaint(req, res, next) {
  try {
    const { text } = req.body;
    if (!text || text.trim().length < 5) {
      return res.status(400).json({ message: 'Text is required for categorization.' });
    }
    const result = await categorizeComplaintAI({ text });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function summarizeComplaint(req, res, next) {
  try {
    const { complaintId, title, description, category, building } = req.body;
    if (complaintId) {
      const complaint = await Complaint.findById(complaintId);
      if (!complaint) {
        return res.status(404).json({ message: 'Complaint not found.' });
      }
      const result = await summarizeComplaintAI({
        title: complaint.title,
        description: complaint.description,
        category: complaint.category,
        building: complaint.building,
      });
      complaint.aiSummary = result.summary;
      await complaint.save();
      return res.json(result);
    }
    const result = await summarizeComplaintAI({ title, description, category, building });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function checkDuplicates(req, res, next) {
  try {
    const { title = '', description = '', category = '', building = '' } = req.body;
    if (!title.trim() && !description.trim()) {
      return res.json({ matches: [] });
    }

    // Only compare against active, non-sensitive, non-anonymous complaints for privacy
    const candidates = await Complaint.find({
      status: { $in: ACTIVE_STATUSES },
      isSensitive: false,
      isAnonymous: false,
    })
      .select('trackingId title description category building floorRoom status supporters createdAt')
      .sort({ createdAt: -1 })
      .limit(100);

    const matches = candidates
      .map((item) => ({
        _id: item._id,
        trackingId: item.trackingId,
        title: item.title,
        category: item.category,
        building: item.building,
        floorRoom: item.floorRoom,
        status: item.status,
        supportersCount: item.supporters?.length || 0,
        createdAt: item.createdAt,
        similarity: computeComplaintSimilarity(
          { title, description, category, building },
          item
        ),
      }))
      .filter((m) => m.similarity >= 0.32)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    res.json({ matches });
  } catch (err) {
    next(err);
  }
}
