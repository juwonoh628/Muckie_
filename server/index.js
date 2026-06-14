import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { mkdirSync } from 'fs';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const uploadsDir = path.join(rootDir, 'uploads');
mkdirSync(uploadsDir, { recursive: true });

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg');
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});
const upload = multer({ storage });

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  friendCode: { type: String, unique: true, required: true },
  passwordHash: { type: String, required: true },
  profileImage: String,
  bio: { type: String, default: '' },
  gatheringScene: { type: String, default: 'park' },
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  photoUrl: String,
  pixelImageData: String,
  pixelCategory: { type: String, default: 'Etc' },
  pixelIcon: { type: String, default: 'etc' },
  dateEaten: String,
  isRepresentative: { type: Boolean, default: false },
  restaurantName: String,
  rating: Number,
  location: String,
  note: String,
  tags: [String],
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    username: String,
    text: String,
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

const UserModel = mongoose.model('User', userSchema);
const PostModel = mongoose.model('Post', postSchema);

let mongoReady = false;
if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => {
      mongoReady = true;
      console.log('MongoDB connected');
    })
    .catch((error) => {
      console.log(`MongoDB unavailable, using in-memory data: ${error.message}`);
    });
}

const memory = {
  users: [],
  posts: []
};

const makeFriendCode = (username, seed = Date.now()) => {
  const prefix = String(username || 'MU').replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase().padEnd(4, 'X');
  return `${prefix}-${String(seed).slice(-4)}`;
};

const publicUser = (user) => ({
  id: String(user._id || user.id),
  username: user.username,
  friendCode: user.friendCode || makeFriendCode(user.username, user._id || user.id),
  profileImage: user.profileImage || '',
  bio: user.bio || '',
  gatheringScene: user.gatheringScene || 'park',
  following: (user.following || []).map(String)
});

const publicPost = (post) => {
  const user = post.user && typeof post.user === 'object' ? post.user : memory.users.find((u) => String(u.id) === String(post.user));
  return {
    id: String(post._id || post.id),
    user: user ? publicUser(user) : null,
    photoUrl: post.photoUrl,
    pixelImageData: post.pixelImageData || '',
    pixelCategory: post.pixelCategory || 'Etc',
    pixelIcon: post.pixelIcon || 'etc',
    dateEaten: post.dateEaten,
    isRepresentative: Boolean(post.isRepresentative),
    restaurantName: post.restaurantName,
    rating: post.rating,
    location: post.location,
    note: post.note,
    tags: post.tags || [],
    likes: (post.likes || []).map(String),
    comments: post.comments || [],
    createdAt: post.createdAt
  };
};

const localIso = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

async function findUserById(id) {
  if (mongoReady) return UserModel.findById(id);
  return memory.users.find((user) => String(user.id) === String(id));
}

async function findUserByUsername(username) {
  if (mongoReady) return UserModel.findOne({ username });
  return memory.users.find((user) => user.username.toLowerCase() === username.toLowerCase());
}

async function findUserByFriendCode(friendCode) {
  const normalized = String(friendCode || '').trim().toUpperCase();
  if (mongoReady) return UserModel.findOne({ friendCode: normalized });
  return memory.users.find((user) => String(user.friendCode).toUpperCase() === normalized);
}

async function auth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Authentication required' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await findUserById(payload.id);
    if (!user) return res.status(401).json({ message: 'Invalid token' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
}

async function postsForUser(userId) {
  if (mongoReady) {
    return PostModel.find({ user: userId }).sort({ dateEaten: -1, createdAt: -1 }).populate('user');
  }
  return memory.posts
    .filter((post) => String(post.user) === String(userId))
    .sort((a, b) => `${b.dateEaten}${b.createdAt}`.localeCompare(`${a.dateEaten}${a.createdAt}`));
}

async function seedMemory() {
  if (memory.users.length) return;
  const passwordHash = await bcrypt.hash('password', 10);
  const user = { id: '1', username: 'miso', friendCode: 'MISO-1001', passwordHash, profileImage: '', bio: 'Soft lunches, cafe notes, and weekend noodles.', gatheringScene: 'park', following: ['2'] };
  const friend = { id: '2', username: 'sora', friendCode: 'SORA-2002', passwordHash, profileImage: '', bio: 'Dessert map collector.', gatheringScene: 'room', following: ['1'] };
  memory.users.push(user, friend);
  memory.posts.push(
    {
      id: '1',
      user: '2',
      photoUrl: 'https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=900&q=80',
      pixelImageData: '',
      pixelCategory: 'Main Dish',
      pixelIcon: 'ramen',
      dateEaten: localIso(new Date()),
      isRepresentative: true,
      restaurantName: 'Moon Rice Bar',
      rating: 5,
      location: 'Seoul',
      note: 'Warm rice bowl with bright pickles. Exactly the kind of dinner that fixes a long day.',
      tags: ['Korean food', 'dinner'],
      likes: ['1'],
      comments: [{ user: '1', username: 'miso', text: 'This looks so cozy.', createdAt: new Date() }],
      createdAt: new Date()
    },
    {
      id: '2',
      user: '1',
      photoUrl: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=900&q=80',
      pixelImageData: '',
      pixelCategory: 'Dessert',
      pixelIcon: 'cake',
      dateEaten: localIso(new Date()),
      isRepresentative: true,
      restaurantName: 'Tiny Spoon Cafe',
      rating: 4,
      location: 'Hongdae',
      note: 'Strawberry cake, cloud-soft cream, and a quiet corner table.',
      tags: ['dessert', 'cafe'],
      likes: [],
      comments: [],
      createdAt: new Date()
    }
  );
}
await seedMemory();

app.post('/api/auth/signup', async (req, res) => {
  const { username, password, bio = '' } = req.body;
  if (!username || !password) return res.status(400).json({ message: 'Username and password are required' });
  const existing = await findUserByUsername(username);
  if (existing) return res.status(409).json({ message: 'Username already taken' });
  const passwordHash = await bcrypt.hash(password, 10);
  const friendCode = makeFriendCode(username);
  const user = mongoReady
    ? await UserModel.create({ username, friendCode, passwordHash, bio, following: [] })
    : { id: String(Date.now()), username, friendCode, passwordHash, bio, profileImage: '', following: [] };
  if (!mongoReady) memory.users.push(user);
  const token = jwt.sign({ id: String(user._id || user.id) }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: publicUser(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await findUserByUsername(username || '');
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid username or password' });
  }
  const token = jwt.sign({ id: String(user._id || user.id) }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: publicUser(user) });
});

app.get('/api/me', auth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

app.put('/api/me', auth, upload.single('profileImage'), async (req, res) => {
  const updates = {
    bio: req.body.bio ?? req.user.bio ?? '',
    profileImage: req.file ? `/uploads/${req.file.filename}` : (req.user.profileImage || '')
  };
  if (mongoReady) {
    const user = await UserModel.findByIdAndUpdate(req.user._id, updates, { new: true });
    return res.json({ user: publicUser(user) });
  }
  Object.assign(req.user, updates);
  res.json({ user: publicUser(req.user) });
});

app.put('/api/me/gathering-scene', auth, async (req, res) => {
  const scene = String(req.body.scene || 'park').trim();
  const allowedScenes = ['park', 'classroom', 'room', 'library', 'beach', 'campus', 'nightdesk', 'suitcase', 'scrapbook'];
  if (!allowedScenes.includes(scene)) return res.status(400).json({ message: 'Unknown gathering scene' });
  if (mongoReady) {
    const user = await UserModel.findByIdAndUpdate(req.user._id, { gatheringScene: scene }, { new: true });
    return res.json({ user: publicUser(user) });
  }
  req.user.gatheringScene = scene;
  res.json({ user: publicUser(req.user) });
});

app.get('/api/users', auth, async (_req, res) => {
  const users = mongoReady ? await UserModel.find().sort({ username: 1 }) : memory.users;
  res.json({ users: users.map(publicUser) });
});

app.get('/api/users/:username', auth, async (req, res) => {
  const user = await findUserByUsername(req.params.username);
  if (!user) return res.status(404).json({ message: 'User not found' });
  const posts = await postsForUser(user._id || user.id);
  res.json({ user: publicUser(user), posts: posts.map(publicPost) });
});

app.get('/api/friends/code/:friendCode', auth, async (req, res) => {
  const user = await findUserByFriendCode(req.params.friendCode);
  if (!user) return res.status(404).json({ message: 'Friend code not found' });
  res.json({ user: publicUser(user) });
});

app.post('/api/users/:id/follow', auth, async (req, res) => {
  const targetId = req.params.id;
  const meId = String(req.user._id || req.user.id);
  if (targetId === meId) return res.status(400).json({ message: 'You cannot follow yourself' });
  const current = (req.user.following || []).map(String);
  const next = current.includes(targetId) ? current.filter((id) => id !== targetId) : [...current, targetId];
  if (mongoReady) {
    const user = await UserModel.findByIdAndUpdate(req.user._id, { following: next }, { new: true });
    return res.json({ user: publicUser(user) });
  }
  req.user.following = next;
  res.json({ user: publicUser(req.user) });
});

app.get('/api/posts/feed', auth, async (req, res) => {
  const following = (req.user.following || []).map(String);
  const ids = [...following, String(req.user._id || req.user.id)];
  const posts = mongoReady
    ? await PostModel.find({ user: { $in: ids } }).sort({ createdAt: -1 }).limit(50).populate('user')
    : memory.posts.filter((post) => ids.includes(String(post.user))).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ posts: posts.map(publicPost) });
});

app.get('/api/posts/:id', auth, async (req, res) => {
  const post = mongoReady
    ? await PostModel.findById(req.params.id).populate('user')
    : memory.posts.find((item) => String(item.id) === String(req.params.id));
  if (!post) return res.status(404).json({ message: 'Post not found' });
  res.json({ post: publicPost(post) });
});

app.post('/api/posts', auth, upload.single('photo'), async (req, res) => {
  const postData = {
    user: req.user._id || req.user.id,
    photoUrl: req.file ? `/uploads/${req.file.filename}` : req.body.photoUrl,
    pixelImageData: req.body.pixelImageData || '',
    pixelCategory: req.body.pixelCategory || 'Etc',
    pixelIcon: req.body.pixelIcon || 'etc',
    dateEaten: req.body.dateEaten,
    isRepresentative: false,
    restaurantName: req.body.restaurantName,
    rating: Number(req.body.rating || 3),
    location: req.body.location,
    note: req.body.note,
    tags: String(req.body.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean),
    likes: [],
    comments: []
  };
  const post = mongoReady
    ? await PostModel.create(postData)
    : { id: String(Date.now()), ...postData, createdAt: new Date() };
  if (!mongoReady) memory.posts.push(post);
  const sameDatePosts = mongoReady
    ? await PostModel.find({ user: req.user._id, dateEaten: postData.dateEaten })
    : memory.posts.filter((item) => String(item.user) === String(req.user.id) && item.dateEaten === postData.dateEaten);
  if (sameDatePosts.length === 1) {
    post.isRepresentative = true;
    if (mongoReady) await post.save();
  }
  const hydrated = mongoReady ? await post.populate('user') : post;
  res.status(201).json({ post: publicPost(hydrated) });
});

app.post('/api/posts/:id/representative', auth, async (req, res) => {
  const userId = String(req.user._id || req.user.id);
  const post = mongoReady
    ? await PostModel.findById(req.params.id)
    : memory.posts.find((item) => String(item.id) === String(req.params.id));
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (String(post.user) !== userId) return res.status(403).json({ message: 'Only your own posts can be featured' });

  if (mongoReady) {
    await PostModel.updateMany({ user: req.user._id, dateEaten: post.dateEaten }, { isRepresentative: false });
    post.isRepresentative = true;
    await post.save();
    const posts = await postsForUser(req.user._id);
    return res.json({ posts: posts.map(publicPost) });
  }

  memory.posts.forEach((item) => {
    if (String(item.user) === userId && item.dateEaten === post.dateEaten) item.isRepresentative = false;
  });
  post.isRepresentative = true;
  const posts = await postsForUser(req.user.id);
  res.json({ posts: posts.map(publicPost) });
});

app.post('/api/posts/:id/like', auth, async (req, res) => {
  const userId = String(req.user._id || req.user.id);
  const post = mongoReady ? await PostModel.findById(req.params.id).populate('user') : memory.posts.find((item) => String(item.id) === String(req.params.id));
  if (!post) return res.status(404).json({ message: 'Post not found' });
  const likes = (post.likes || []).map(String);
  post.likes = likes.includes(userId) ? likes.filter((id) => id !== userId) : [...likes, userId];
  if (mongoReady) await post.save();
  res.json({ post: publicPost(post) });
});

app.post('/api/posts/:id/comments', auth, async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Comment text is required' });
  const post = mongoReady ? await PostModel.findById(req.params.id).populate('user') : memory.posts.find((item) => String(item.id) === String(req.params.id));
  if (!post) return res.status(404).json({ message: 'Post not found' });
  post.comments.push({ user: req.user._id || req.user.id, username: req.user.username, text, createdAt: new Date() });
  if (mongoReady) await post.save();
  res.status(201).json({ post: publicPost(post) });
});

const distDir = path.join(rootDir, 'dist');
app.use(express.static(distDir));
app.get('*splat', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Muckie server running on http://localhost:${PORT}`);
});
