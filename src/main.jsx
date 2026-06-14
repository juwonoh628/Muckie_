import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const API = '/api';
const imageUrl = (url) => !url ? '' : url.startsWith('http') ? url : url;
const collectionCategories = ['Main Dish', 'Drink', 'Dessert', 'Healthy', 'Etc'];
const pixelFoodOptions = [
  ['salad', 'Salad'],
  ['hamburger', 'Burger'],
  ['spaghetti', 'Spaghetti'],
  ['cola', 'Cola'],
  ['ice cream', 'Ice Cream'],
  ['pizza', 'Pizza'],
  ['ramen', 'Ramen'],
  ['coffee', 'Coffee'],
  ['cake', 'Cake']
];
const gatheringSpriteAssets = {
  salad: '/sprites/salad.png',
  hamburger: '/sprites/hamburger.png',
  spaghetti: '/sprites/spaghetti.png',
  cola: '/sprites/cola.png',
  'ice cream': '/sprites/ice-cream.png',
  pizza: '/sprites/pizza.png',
  ramen: '/sprites/ramen.png',
  coffee: '/sprites/coffee.png',
  cake: '/sprites/cake.png'
};
const gatheringScenes = [
  { value: 'park', label: 'Sunny Picnic Park', description: 'Green grass, blanket, flowers, lake', image: '/scenes/park.png' },
  { value: 'classroom', label: 'School Desk', description: 'Books, pencils, classroom sunshine', image: '/scenes/classroom.png' },
  { value: 'room', label: 'My Room', description: 'Cozy bedroom, plants, warm lighting', image: '/scenes/room.png' },
  { value: 'library', label: 'Library Table', description: 'Books, lamp, study atmosphere', image: '/scenes/library.png' },
  { value: 'beach', label: 'Beach Picnic', description: 'Beach towel, umbrella, ocean view', image: '/scenes/beach.png' },
  { value: 'campus', label: 'Autumn Campus', description: 'Fall leaves, bench, warm colors', image: '/scenes/campus.png' },
  { value: 'nightdesk', label: 'Late Night Desk', description: 'Laptop, notebook, coffee, night lighting', image: '/scenes/nightdesk.png' },
  { value: 'suitcase', label: 'Travel Suitcase', description: 'Open suitcase, postcards, souvenirs', image: '/scenes/suitcase.png' },
  { value: 'scrapbook', label: 'Scrapbook Page', description: 'Journal page, stickers, photo frames', image: '/scenes/scrapbook.png' }
];
const localIso = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const today = localIso(new Date());

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [me, setMe] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [page, setPage] = useState({ name: token ? 'calendar' : 'auth' });

  const api = async (path, options = {}) => {
    const headers = options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' };
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { ...headers, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Something went wrong');
    return data;
  };

  const saveSession = (nextToken, user) => {
    setToken(nextToken);
    setMe(user);
    localStorage.setItem('token', nextToken);
    localStorage.setItem('user', JSON.stringify(user));
    setPage({ name: 'calendar' });
  };

  const logout = () => {
    localStorage.clear();
    setToken('');
    setMe(null);
    setPage({ name: 'auth' });
  };

  useEffect(() => {
    if (!token) return;
    api('/me').then(({ user }) => {
      setMe(user);
      localStorage.setItem('user', JSON.stringify(user));
    }).catch(logout);
  }, [token]);

  return (
    <div className="app">
      {token && <Nav me={me} page={page} setPage={setPage} logout={logout} />}
      <main>
        {!token && <Auth saveSession={saveSession} />}
        {token && page.name === 'feed' && <Feed api={api} me={me} setPage={setPage} />}
        {token && page.name === 'calendar' && <CalendarPage api={api} me={me} username={me?.username} setPage={setPage} title="My Muckie Calendar" />}
        {token && page.name === 'collection' && <CollectionPage api={api} me={me} setPage={setPage} />}
        {token && page.name === 'gathering' && <GatheringPage api={api} me={me} setMe={setMe} />}
        {token && page.name === 'profile' && <Profile api={api} me={me} setMe={setMe} setPage={setPage} username={page.username || me?.username} />}
        {token && page.name === 'post' && <PostDetail api={api} me={me} postId={page.id} setPage={setPage} />}
      </main>
    </div>
  );
}

function Nav({ me, page, setPage, logout }) {
  const items = [
    ['calendar', 'Monthly View'],
    ['collection', 'Collection'],
    ['gathering', 'Gathering'],
    ['profile', 'Friends']
  ];
  return (
    <header className="topbar">
      <button className="brand" onClick={() => setPage({ name: 'calendar' })}>
        <span className="logo">M</span>
        <span>Muckie</span>
      </button>
      <nav>
        {items.map(([name, label]) => (
          <button key={name} className={page.name === name ? 'active' : ''} onClick={() => setPage({ name })}>{label}</button>
        ))}
      </nav>
      <div className="nav-user">
        <Avatar user={me} />
        <button onClick={logout}>Log out</button>
      </div>
    </header>
  );
}

function Auth({ saveSession }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: 'miso', password: 'password', bio: '' });
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const response = await fetch(`${API}/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      saveSession(data.token, data.user);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-hero">
        <p className="eyebrow">Food diary social calendar</p>
        <h1>Muckie</h1>
        <p>A soft little meal calendar for saving tasty days, choosing favorite photos, and sharing cozy bites with friends.</p>
      </div>
      <form className="panel auth-card" onSubmit={submit}>
        <div className="tabs">
          <button type="button" className={mode === 'login' ? 'selected' : ''} onClick={() => setMode('login')}>Login</button>
          <button type="button" className={mode === 'signup' ? 'selected' : ''} onClick={() => setMode('signup')}>Signup</button>
        </div>
        <label>Username<input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></label>
        <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        {mode === 'signup' && <label>Bio<textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>}
        {error && <p className="error">{error}</p>}
        <button className="primary">Enter diary</button>
        <p className="hint">Demo login: miso / password</p>
      </form>
    </section>
  );
}

function Feed({ api, me, setPage }) {
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  useEffect(() => {
    api('/posts/feed').then((data) => setPosts(data.posts));
    api('/users').then((data) => setUsers(data.users));
  }, []);

  return (
    <section className="layout">
      <div>
        <SectionTitle eyebrow="Recent bites" title="Friend Feed" />
        <div className="feed-list">
          {posts.map((post) => <PostCard key={post.id} post={post} me={me} api={api} setPage={setPage} />)}
        </div>
      </div>
      <aside className="panel sidebar">
        <h3>Find friends</h3>
        {users.filter((user) => user.id !== me?.id).map((user) => (
          <button className="friend-row" key={user.id} onClick={() => setPage({ name: 'profile', username: user.username })}>
            <Avatar user={user} />
            <span>{user.username}</span>
          </button>
        ))}
      </aside>
    </section>
  );
}

function CalendarPage({ api, me, username, setPage, title }) {
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [month, setMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(today);
  const [entryDate, setEntryDate] = useState('');
  const [savedPixel, setSavedPixel] = useState(null);

  useEffect(() => {
    if (!username) return;
    api(`/users/${username}`).then((data) => {
      setProfile(data.user);
      setPosts(data.posts);
    });
  }, [username]);

  const selectedPosts = posts.filter((post) => post.dateEaten === selectedDate);
  const canChooseRepresentative = me?.username === profile?.username;
  const canAddEntries = canChooseRepresentative;

  const setRepresentative = async (post) => {
    const data = await api(`/posts/${post.id}/representative`, { method: 'POST' });
    setPosts(data.posts);
  };

  const addEntry = async (body) => {
    const data = await api('/posts', { method: 'POST', body });
    setPosts((current) => [data.post, ...current]);
    setSelectedDate(data.post.dateEaten);
    setEntryDate('');
    setSavedPixel(data.post);
  };

  return (
    <section>
      <SectionTitle eyebrow={profile?.username || ''} title={title || `${profile?.username}'s Calendar`} />
      <div className="calendar-layout">
        <div className="panel calendar-panel">
          <Calendar
            month={month}
            setMonth={setMonth}
            posts={posts}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            onAddDate={canAddEntries ? setEntryDate : null}
          />
        </div>
        {selectedPosts.length > 0 && (
          <div className="panel day-panel">
            <h3>{formatDate(selectedDate)}</h3>
            {selectedPosts.length > 1 && canChooseRepresentative && <p className="helper">Choose the photo that fills this day on your calendar.</p>}
            {selectedPosts.map((post) => (
              <EntryInfoCard
                key={post.id}
                post={post}
                setPage={setPage}
                canChooseRepresentative={canChooseRepresentative}
                onSetRepresentative={setRepresentative}
              />
            ))}
          </div>
        )}
      </div>
      {entryDate && (
        <EntryModal date={entryDate} onClose={() => setEntryDate('')} onSubmit={addEntry} />
      )}
      {savedPixel && (
        <PixelSavedModal post={savedPixel} onClose={() => setSavedPixel(null)} />
      )}
    </section>
  );
}

function Calendar({ month, setMonth, posts, selectedDate, setSelectedDate, onAddDate }) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const first = new Date(year, monthIndex, 1);
  const startOffset = first.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = Array.from({ length: 42 }, (_, index) => {
    const day = index - startOffset + 1;
    return day > 0 && day <= daysInMonth ? new Date(year, monthIndex, day) : null;
  });
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();
  const monthTitle = month.toLocaleString('en', { month: 'long', year: 'numeric' });
  const byDate = groupBy(posts, 'dateEaten');

  return (
    <>
      <div className="calendar-hero">
        <div>
          <h1>{monthTitle}</h1>
        </div>
        <div className="month-controls">
          <button onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}>‹</button>
          <button onClick={() => setMonth(new Date())}>Today</button>
          <button onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}>›</button>
        </div>
      </div>
      <div className="weekdays">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span key={day}>{day}</span>)}</div>
      <div className="calendar-grid">
        {cells.map((date, index) => {
          const iso = date ? localIso(date) : '';
          const dayPosts = iso ? byDate[iso] || [] : [];
          const representative = dayPosts.find((post) => post.isRepresentative) || dayPosts[0];
          const outsideDay = !date ? (index < startOffset ? prevMonthDays - startOffset + index + 1 : index - startOffset - daysInMonth + 1) : '';
          return (
            <button
              key={index}
              className={`day-cell ${!date ? 'outside' : ''} ${iso === selectedDate ? 'picked' : ''} ${representative ? 'has-photo' : ''}`}
              disabled={!date}
              onClick={() => setSelectedDate(iso)}
              onDoubleClick={() => date && onAddDate?.(iso)}
            >
              {representative && <img className="day-cover" src={imageUrl(representative.photoUrl)} alt="" />}
              <span className="day-number">{date ? date.getDate() : outsideDay}</span>
              {dayPosts.length > 1 && <span className="photo-count">{dayPosts.length}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

function EntryModal({ date, onClose, onSubmit }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="panel modal-card" role="dialog" aria-modal="true" aria-label="Add food entry" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div>
            <p className="eyebrow">New muckie</p>
            <h2>{formatDate(date)}</h2>
          </div>
          <button className="close-button" onClick={onClose}>Close</button>
        </div>
        <AddEntryForm date={date} onSubmit={onSubmit} />
      </div>
    </div>
  );
}

function AddEntryForm({ date, onSubmit }) {
  const [form, setForm] = useState({ dateEaten: date, restaurantName: '', rating: 5, location: '', note: '', tags: '' });
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [pixelChoice, setPixelChoice] = useState('auto');
  const [error, setError] = useState('');

  useEffect(() => {
    setForm((current) => ({ ...current, dateEaten: date }));
  }, [date]);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => body.append(key, value));
      const category = categorizeFood(`${form.restaurantName} ${form.tags} ${form.note}`);
      const icon = pixelChoice === 'auto' ? pickPixelIcon(`${form.restaurantName} ${form.tags} ${form.note}`) : pixelChoice;
      body.append('pixelCategory', category);
      body.append('pixelIcon', icon);
      body.append('pixelImageData', makePixelIcon(icon));
      if (photo) {
        body.append('photo', photo);
      }
      await onSubmit(body);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
      <form className="entry-form" onSubmit={submit}>
        <label className="photo-picker">
          {preview ? <img src={preview} alt="Food preview" /> : <span>Choose food photo</span>}
          <input type="file" accept="image/*" onChange={(e) => {
            const file = e.target.files?.[0];
            setPhoto(file);
            setPreview(file ? URL.createObjectURL(file) : '');
          }} />
        </label>
        <div className="form-grid">
          <label>Date eaten<input type="date" value={form.dateEaten} onChange={(e) => setForm({ ...form, dateEaten: e.target.value })} required /></label>
          <label>Restaurant<input value={form.restaurantName} onChange={(e) => setForm({ ...form, restaurantName: e.target.value })} required /></label>
          <label>Rating<select value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
          <label>Location<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
          <label className="wide">Tags<input placeholder="Korean food, dessert, cafe" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></label>
          <label className="wide">Diary note<textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
          <div className="wide pixel-picker-field">
            <span>Collection pixel</span>
            <div className="pixel-choice-grid">
              <button type="button" className={pixelChoice === 'auto' ? 'selected' : ''} onClick={() => setPixelChoice('auto')}>
                <img src={makePixelIcon(pickPixelIcon(`${form.restaurantName} ${form.tags} ${form.note}`))} alt="" />
                <small>Auto</small>
              </button>
              {pixelFoodOptions.map(([value, label]) => (
                <button type="button" key={value} className={pixelChoice === value ? 'selected' : ''} onClick={() => setPixelChoice(value)}>
                  <img src={makePixelIcon(value)} alt="" />
                  <small>{label}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
        {error && <p className="error">{error}</p>}
        <button className="primary">Save entry</button>
      </form>
  );
}

function PixelSavedModal({ post, onClose }) {
  return (
    <div className="modal-backdrop pixel-save-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="pixel-save-card" role="dialog" aria-modal="true" aria-label="Saved to collection" onMouseDown={(event) => event.stopPropagation()}>
        <p className="sparkles">✦</p>
        <h2>Added to your collection!</h2>
        <div className="pixel-preview-frame">
          <img src={getGatheringPixelImage(post)} alt="" />
        </div>
        <h3>{post.restaurantName}</h3>
        <p>{getPixelCategory(post)} · {formatDate(post.dateEaten)}</p>
        <button className="primary" onClick={onClose}>OK</button>
      </div>
    </div>
  );
}

async function pixelizeFile(file) {
  const dataUrl = await fileToDataUrl(file);
  const image = await loadImage(dataUrl);
  const canvas = document.createElement('canvas');
  const size = 64;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const crop = Math.min(image.width, image.height);
  const sx = (image.width - crop) / 2;
  const sy = (image.height - crop) / 2;
  const mini = document.createElement('canvas');
  mini.width = 16;
  mini.height = 16;
  const miniCtx = mini.getContext('2d');
  miniCtx.imageSmoothingEnabled = false;
  miniCtx.drawImage(image, sx, sy, crop, crop, 0, 0, 16, 16);
  ctx.drawImage(mini, 0, 0, 16, 16, 0, 0, size, size);
  return canvas.toDataURL('image/png');
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function Profile({ api, me, setMe, setPage, username }) {
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [friendCode, setFriendCode] = useState('');
  const [friendMessage, setFriendMessage] = useState('');
  const isMe = me?.username === username;
  const isFollowing = me?.following?.includes(profile?.id);
  const friends = users.filter((user) => (me?.following || []).includes(user.id));

  const load = () => api(`/users/${username}`).then((data) => {
    setProfile(data.user);
    setPosts(data.posts);
  });
  useEffect(() => { if (username) load(); }, [username]);
  useEffect(() => {
    api('/users').then((data) => setUsers(data.users));
  }, [me?.following?.join(',')]);

  const follow = async () => {
    const data = await api(`/users/${profile.id}/follow`, { method: 'POST' });
    setMe(data.user);
    localStorage.setItem('user', JSON.stringify(data.user));
  };

  const addFriendById = async (event) => {
    event.preventDefault();
    const codeToAdd = friendCode.trim();
    if (!codeToAdd) return;
    setFriendMessage('');
    try {
      const data = await api(`/friends/code/${encodeURIComponent(codeToAdd)}`);
      if (data.user.id === me.id) {
        setFriendMessage('That is your own friend code.');
        return;
      }
      if ((me.following || []).includes(data.user.id)) {
        setFriendMessage(`${data.user.username} is already your friend.`);
        return;
      }
      const updated = await api(`/users/${data.user.id}/follow`, { method: 'POST' });
      setMe(updated.user);
      localStorage.setItem('user', JSON.stringify(updated.user));
      setFriendCode('');
      setFriendMessage(`${data.user.username} was added to your friends.`);
    } catch (err) {
      setFriendMessage(err.message);
    }
  };

  if (!profile) return <p>Loading...</p>;
  return (
    <section>
      {isMe && (
        <div className="profile-grid">
          <section className="panel add-friends-panel">
            <p className="eyebrow">Add Friends</p>
            <h2>Use a friend code</h2>
            <p className="my-id">My code: <strong>{me.friendCode}</strong></p>
            <form className="friend-add-form" onSubmit={addFriendById}>
              <input value={friendCode} onChange={(event) => setFriendCode(event.target.value.toUpperCase())} placeholder="Enter friend code, e.g. SORA-2002" />
              <button>Add friend</button>
            </form>
            {friendMessage && <p className="friend-message">{friendMessage}</p>}
          </section>
          <section className="panel friends-panel">
            <p className="eyebrow">Friends</p>
            <h2>My Friends</h2>
            <div className="friend-list">
              {friends.length === 0 && <p className="empty">No friends yet. Add someone with their friend code.</p>}
              {friends.map((friend) => (
                <button
                  key={friend.id}
                  className="profile-friend-card"
                  onClick={() => setPage({ name: 'profile', username: friend.username })}
                >
                  <Avatar user={friend} />
                  <span>
                    <strong>{friend.username}</strong>
                    <small>{friend.friendCode}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
      {!isMe && (
        <div className="profile-head panel">
          <Avatar user={profile} large />
          <div>
            <h1>{profile.username}</h1>
            <p>{isFollowing ? 'Friend calendar' : 'Private Muckie profile'}</p>
          </div>
          <button className="primary" onClick={follow}>{isFollowing ? 'Following' : 'Follow'}</button>
        </div>
      )}
      {!isMe && isFollowing && <CalendarPage api={api} me={me} username={username} setPage={setPage} title={`${profile.username}'s Muckie Calendar`} />}
      {!isMe && !isFollowing && (
        <section className="panel locked-calendar">
          <p className="eyebrow">Private calendar</p>
          <h2>Follow {profile.username} to view their Muckie calendar.</h2>
          <button className="primary" onClick={follow}>Follow friend</button>
        </section>
      )}
      {!isMe && isFollowing && (
        <div className="post-grid">
          {posts.map((post) => <MiniEntry key={post.id} post={post} setPage={setPage} />)}
        </div>
      )}
    </section>
  );
}

function CollectionPage({ api, me, setPage }) {
  const [posts, setPosts] = useState([]);
  const [category, setCategory] = useState('All');
  useEffect(() => {
    api(`/users/${me.username}`).then((data) => setPosts(data.posts));
  }, [me.username]);
  const collection = posts.filter((post) => post.user?.id === me.id);
  const filtered = category === 'All' ? collection : collection.filter((post) => getPixelCategory(post) === category);

  return (
    <section className="pixel-page">
      <div className="pixel-page-head">
        <div>
          <p className="eyebrow">Collection & Gathering</p>
          <h1>My Collection</h1>
        </div>
        <div className="pixel-tabs">
          {['All', ...collectionCategories].map((item) => (
            <button key={item} className={category === item ? 'selected' : ''} onClick={() => setCategory(item)}>{item}</button>
          ))}
        </div>
      </div>
      <div className="collection-grid">
        {filtered.length === 0 && <p className="empty pixel-empty">Saved meals will become pixel foods here automatically.</p>}
        {filtered.map((post) => (
          <button className="collection-item" key={post.id} onClick={() => setPage({ name: 'post', id: post.id })}>
            <img src={getGatheringPixelImage(post)} alt="" />
            <span>{post.restaurantName}</span>
            <small>{getPixelCategory(post)}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function GatheringPage({ api, me, setMe }) {
  const [posts, setPosts] = useState([]);
  const [month, setMonth] = useState(new Date());
  const [scene, setScene] = useState(localStorage.getItem('muckieGatheringScene') || me?.gatheringScene || 'park');
  const [sceneMessage, setSceneMessage] = useState('');
  const [customSceneImage, setCustomSceneImage] = useState(localStorage.getItem('muckieCustomScene') || '');
  const [stickers, setStickers] = useState([]);
  const [selectedStickerId, setSelectedStickerId] = useState('');
  const [draggingSticker, setDraggingSticker] = useState(null);
  useEffect(() => {
    api(`/users/${me.username}`).then((data) => setPosts(data.posts));
  }, [me.username]);
  useEffect(() => {
    setScene(localStorage.getItem('muckieGatheringScene') || me?.gatheringScene || 'park');
  }, [me?.gatheringScene]);
  const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
  const monthPosts = posts.filter((post) => post.dateEaten?.startsWith(monthKey));
  const selectedScene = gatheringScenes.find((item) => item.value === scene);
  const sceneImage = scene === 'custom' ? customSceneImage : selectedScene?.image;

  const selectScene = async (nextScene) => {
    setScene(nextScene);
    localStorage.setItem('muckieGatheringScene', nextScene);
    setSceneMessage('');
    if (nextScene === 'custom') return;
    try {
      const data = await api('/me/gathering-scene', {
        method: 'PUT',
        body: JSON.stringify({ scene: nextScene })
      });
      setMe(data.user);
      localStorage.setItem('user', JSON.stringify(data.user));
      setSceneMessage('Scene saved');
    } catch (err) {
      setSceneMessage(err.message);
    }
  };

  const uploadCustomScene = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result || '');
      setCustomSceneImage(value);
      localStorage.setItem('muckieCustomScene', value);
      localStorage.setItem('muckieGatheringScene', 'custom');
      setScene('custom');
      setSceneMessage('Custom background ready');
    };
    reader.readAsDataURL(file);
  };

  const addSticker = (post) => {
    const index = stickers.length;
    const id = `${post.id}-${Date.now()}`;
    setStickers((current) => [
      ...current,
      {
        id,
        postId: post.id,
        src: getGatheringPixelImage(post),
        label: post.restaurantName,
        x: 18 + ((index * 17) % 58),
        y: 24 + ((index * 23) % 48),
        rotate: ((index * 31) % 20) - 10,
        size: 128
      }
    ]);
    setSelectedStickerId(id);
  };

  const updateSelectedSticker = (updates) => {
    setStickers((current) => current.map((item) => (
      item.id === selectedStickerId ? { ...item, ...updates } : item
    )));
  };

  const selectedSticker = stickers.find((item) => item.id === selectedStickerId);

  const moveSticker = (event) => {
    if (!draggingSticker) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left - draggingSticker.offsetX) / rect.width) * 100;
    const y = ((event.clientY - rect.top - draggingSticker.offsetY) / rect.height) * 100;
    setStickers((current) => current.map((item) => (
      item.id === draggingSticker.id
        ? { ...item, x: Math.max(0, Math.min(88, x)), y: Math.max(0, Math.min(78, y)) }
        : item
    )));
  };

  return (
    <section className="pixel-page">
      <div className="pixel-page-head">
        <div>
          <p className="eyebrow">Pixel picnic</p>
          <h1>Gathering</h1>
        </div>
        <div className="month-controls pixel-month">
          <button onClick={() => { setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1)); setStickers([]); }}>‹</button>
          <button onClick={() => { setMonth(new Date()); setStickers([]); }}>Today</button>
          <button onClick={() => { setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1)); setStickers([]); }}>›</button>
        </div>
      </div>
      <div className="gather-actions">
        <strong>{month.toLocaleString('en', { month: 'long', year: 'numeric' })}</strong>
        <button className="primary gather-button" onClick={() => { setStickers([]); setSelectedStickerId(''); }}>Clear stickers</button>
      </div>
      <section className="scene-selection">
        <div className="scene-selection-head">
          <div>
            <p className="eyebrow">Gathering Scene</p>
            <h2>Choose a background</h2>
          </div>
          {sceneMessage && <span>{sceneMessage}</span>}
        </div>
        <div className="scene-picker">
        {gatheringScenes.map(({ value, label, description, image }, index) => (
          <button key={value} className={`scene-card ${scene === value ? 'selected' : ''}`} onClick={() => selectScene(value)}>
            <span className="scene-number">{String(index + 1).padStart(2, '0')}</span>
            <img className="scene-thumbnail-img" src={image} alt="" />
            <strong>{label}</strong>
            <small>{description}</small>
          </button>
        ))}
          <label className={`scene-card custom-scene-card ${scene === 'custom' ? 'selected' : ''}`}>
            <span className="scene-number">+</span>
            {customSceneImage ? <img className="scene-thumbnail-img" src={customSceneImage} alt="" /> : <div className="custom-scene-placeholder">Choose from gallery</div>}
            <strong>My Gallery Photo</strong>
            <small>Place pixel food stickers on your own image</small>
            <input type="file" accept="image/*" onChange={uploadCustomScene} />
          </label>
        </div>
      </section>
      <div className="sticker-workspace">
        <div
          className="sticker-stage"
          style={sceneImage ? { backgroundImage: `url(${sceneImage})` } : undefined}
          onPointerMove={moveSticker}
          onPointerUp={() => setDraggingSticker(null)}
          onPointerLeave={() => setDraggingSticker(null)}
        >
          {stickers.length === 0 && <p>Tap foods below to place them like stickers.</p>}
          {stickers.map((item) => (
            <img
              key={item.id}
              className={`picnic-food ${selectedStickerId === item.id ? 'selected' : ''}`}
              src={item.src}
              alt=""
              style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${item.size}px`, height: `${item.size}px`, transform: `rotate(${item.rotate}deg)` }}
              title={item.label}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                setSelectedStickerId(item.id);
                const rect = event.currentTarget.parentElement.getBoundingClientRect();
                setDraggingSticker({
                  id: item.id,
                  offsetX: event.clientX - rect.left - (item.x / 100) * rect.width,
                  offsetY: event.clientY - rect.top - (item.y / 100) * rect.height
                });
              }}
            />
          ))}
        </div>
        <div className="sticker-tray">
          <div>
            <p className="eyebrow">Collection stickers</p>
            <strong>{monthPosts.length} foods this month</strong>
          </div>
          {selectedSticker && (
            <div className="sticker-controls">
              <div>
                <strong>{selectedSticker.label}</strong>
                <button onClick={() => {
                  setStickers((current) => current.filter((item) => item.id !== selectedSticker.id));
                  setSelectedStickerId('');
                }}>Remove</button>
              </div>
              <label>Size
                <input type="range" min="72" max="190" value={selectedSticker.size} onChange={(event) => updateSelectedSticker({ size: Number(event.target.value) })} />
              </label>
              <label>Direction
                <input type="range" min="-45" max="45" value={selectedSticker.rotate} onChange={(event) => updateSelectedSticker({ rotate: Number(event.target.value) })} />
              </label>
            </div>
          )}
          <div className="sticker-list">
            {monthPosts.length === 0 && <p className="empty">No saved foods for this month yet.</p>}
            {monthPosts.map((post) => (
              <button key={post.id} onClick={() => addSticker(post)}>
                <img src={getGatheringPixelImage(post)} alt="" />
                <span>{post.restaurantName}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function PostDetail({ api, me, postId, setPage }) {
  const [post, setPost] = useState(null);
  const [comment, setComment] = useState('');
  useEffect(() => { api(`/posts/${postId}`).then((data) => setPost(data.post)); }, [postId]);
  if (!post) return <p>Loading...</p>;

  const like = async () => {
    const data = await api(`/posts/${post.id}/like`, { method: 'POST' });
    setPost(data.post);
  };
  const addComment = async (event) => {
    event.preventDefault();
    const data = await api(`/posts/${post.id}/comments`, { method: 'POST', body: JSON.stringify({ text: comment }) });
    setPost(data.post);
    setComment('');
  };

  return (
    <section className="detail panel">
      <img className="detail-photo" src={imageUrl(post.photoUrl)} alt={post.restaurantName} />
      <div className="detail-body">
        <button className="link-button" onClick={() => setPage({ name: 'profile', username: post.user.username })}>@{post.user.username}</button>
        <h1>{post.restaurantName}</h1>
        <p className="muted">{formatDate(post.dateEaten)} · {post.location}</p>
        <Stars rating={post.rating} />
        <p>{post.note}</p>
        <TagList tags={post.tags} />
        <button onClick={like}>{post.likes.includes(me.id) ? 'Loved' : 'Love'} · {post.likes.length}</button>
        <div className="comments">
          <h3>Comments</h3>
          {post.comments.map((item, index) => <p key={index}><strong>{item.username}</strong> {item.text}</p>)}
          <form onSubmit={addComment} className="comment-form">
            <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Leave a kind note" />
            <button>Post</button>
          </form>
        </div>
      </div>
    </section>
  );
}

function PostCard({ post, me, api, setPage }) {
  const [item, setItem] = useState(post);
  const liked = item.likes.includes(me?.id);
  const like = async () => {
    const data = await api(`/posts/${item.id}/like`, { method: 'POST' });
    setItem(data.post);
  };
  return (
    <article className="post-card panel">
      <img src={imageUrl(item.photoUrl)} alt={item.restaurantName} onClick={() => setPage({ name: 'post', id: item.id })} />
      <div>
        <button className="link-button" onClick={() => setPage({ name: 'profile', username: item.user.username })}>@{item.user.username}</button>
        <h2 onClick={() => setPage({ name: 'post', id: item.id })}>{item.restaurantName}</h2>
        <p className="muted">{formatDate(item.dateEaten)} · {item.location}</p>
        <Stars rating={item.rating} />
        <p>{item.note}</p>
        <TagList tags={item.tags} />
        <div className="actions">
          <button onClick={like}>{liked ? 'Loved' : 'Love'} · {item.likes.length}</button>
          <button onClick={() => setPage({ name: 'post', id: item.id })}>Comments · {item.comments.length}</button>
        </div>
      </div>
    </article>
  );
}

function MiniEntry({ post, setPage, canChooseRepresentative, onSetRepresentative }) {
  return (
    <div className={`mini-entry ${post.isRepresentative ? 'featured' : ''}`}>
      <button className="mini-entry-main" onClick={() => setPage({ name: 'post', id: post.id })}>
        <img src={imageUrl(post.photoUrl)} alt="" />
        <span>
          <strong>{post.restaurantName}</strong>
          <small>{post.location} · {post.rating}/5</small>
        </span>
      </button>
      {canChooseRepresentative && (
        <button className="feature-button" onClick={() => onSetRepresentative(post)}>
          {post.isRepresentative ? 'Featured' : 'Set cover'}
        </button>
      )}
    </div>
  );
}

function EntryInfoCard({ post, setPage, canChooseRepresentative, onSetRepresentative }) {
  return (
    <article className={`entry-info-card ${post.isRepresentative ? 'featured' : ''}`}>
      <button className="entry-info-photo" onClick={() => setPage({ name: 'post', id: post.id })}>
        <img src={imageUrl(post.photoUrl)} alt={post.restaurantName} />
      </button>
      <div className="entry-info-body">
        <div className="entry-info-head">
          <div>
            <p className="eyebrow">Food entry</p>
            <h4>{post.restaurantName}</h4>
          </div>
          {canChooseRepresentative && (
            <button className="feature-button" onClick={() => onSetRepresentative(post)}>
              {post.isRepresentative ? 'Cover photo' : 'Set cover'}
            </button>
          )}
        </div>
        <dl className="entry-details">
          <div>
            <dt>Date eaten</dt>
            <dd>{formatDate(post.dateEaten)}</dd>
          </div>
          <div>
            <dt>Rating</dt>
            <dd><Stars rating={post.rating} /></dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{post.location || 'No location'}</dd>
          </div>
          <div>
            <dt>Tags</dt>
            <dd>{post.tags?.length ? <TagList tags={post.tags} /> : 'No tags'}</dd>
          </div>
          <div className="entry-note">
            <dt>Diary note</dt>
            <dd>{post.note || 'No note yet.'}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

function SectionTitle({ eyebrow, title }) {
  return <div className="section-title"><p>{eyebrow}</p><h1>{title}</h1></div>;
}

function Avatar({ user, large }) {
  return user?.profileImage
    ? <img className={`avatar ${large ? 'large' : ''}`} src={imageUrl(user.profileImage)} alt={user.username} />
    : <span className={`avatar placeholder ${large ? 'large' : ''}`}>{user?.username?.slice(0, 2).toUpperCase() || 'MU'}</span>;
}

function Stars({ rating }) {
  return <div className="stars">{'★'.repeat(Number(rating || 0))}<span>{'★'.repeat(5 - Number(rating || 0))}</span></div>;
}

function TagList({ tags }) {
  return <div className="tags">{(tags || []).map((tag) => <span key={tag}>{tag}</span>)}</div>;
}

function getPixelCategory(post) {
  return post.pixelCategory || categorizeFood(`${post.restaurantName} ${(post.tags || []).join(' ')} ${post.note}`);
}

function getPixelImage(post) {
  return post.pixelImageData || makePixelIcon(post.pixelIcon || pickPixelIcon(`${post.restaurantName} ${(post.tags || []).join(' ')} ${post.note}`));
}

function getGatheringPixelImage(post) {
  const icon = post.pixelIcon || pickPixelIcon(`${post.restaurantName} ${(post.tags || []).join(' ')} ${post.note}`);
  return gatheringSpriteAssets[icon] || makeGatheringSprite(icon);
}

function categorizeFood(text) {
  const value = String(text || '').toLowerCase();
  if (/(cake|ice|cream|dessert|cookie|pudding|waffle|strawberry)/.test(value)) return 'Dessert';
  if (/(coffee|latte|tea|cola|drink|juice|ade|cafe)/.test(value)) return 'Drink';
  if (/(salad|healthy|fruit|avocado|veggie|vegetable|yogurt)/.test(value)) return 'Healthy';
  if (/(burger|hamburger|pizza|spaghetti|pasta|ramen|rice|noodle|korean|dinner|lunch|steak|sushi)/.test(value)) return 'Main Dish';
  return 'Etc';
}

function pickPixelIcon(text) {
  const value = String(text || '').toLowerCase();
  if (/salad|healthy|avocado|veggie|vegetable/.test(value)) return 'salad';
  if (/hamburger|burger/.test(value)) return 'hamburger';
  if (/spaghetti|pasta/.test(value)) return 'spaghetti';
  if (/cola|soda|drink/.test(value)) return 'cola';
  if (/ice|cream/.test(value)) return 'ice cream';
  if (/cake|dessert|strawberry|cookie/.test(value)) return 'cake';
  if (/pizza/.test(value)) return 'pizza';
  if (/ramen|noodle|korean/.test(value)) return 'ramen';
  if (/coffee|latte|cafe|tea/.test(value)) return 'coffee';
  return 'cake';
}

function makePixelIcon(kind = 'cake') {
  const canvas = document.createElement('canvas');
  const scale = 3;
  const unit = 32;
  canvas.width = unit * scale;
  canvas.height = unit * scale;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.scale(scale, scale);
  ctx.clearRect(0, 0, unit, unit);
  const px = (color, x, y, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const rect = px;
  const shadow = () => rect('rgba(70, 58, 45, 0.22)', 7, 25, 18, 2);
  const plate = () => {
    shadow();
    rect('#d8d2c5', 6, 21, 20, 3);
    rect('#fffefa', 5, 18, 22, 5);
    rect('#dbe6ff', 8, 21, 16, 1);
    rect('#a89f93', 7, 23, 18, 1);
  };
  const draw = {
    salad: () => {
      plate();
      rect('#315a39', 9, 9, 14, 10); rect('#5fa663', 8, 8, 16, 11);
      rect('#8ed06f', 10, 7, 4, 4); rect('#7ac45b', 16, 7, 5, 4); rect('#4f8d62', 11, 14, 8, 4);
      rect('#e6533f', 13, 11, 3, 3); rect('#e6533f', 20, 13, 3, 3); rect('#f4f1e8', 16, 10, 4, 4); rect('#f4f1e8', 11, 16, 3, 3);
      rect('#fffefa', 13, 11, 1, 1); rect('#fffefa', 21, 13, 1, 1);
    },
    hamburger: () => {
      shadow();
      rect('#6d3f22', 7, 10, 18, 12);
      rect('#c18041', 8, 7, 16, 5); rect('#f0bf68', 10, 6, 12, 3);
      rect('#fffefa', 11, 7, 1, 1); rect('#fffefa', 15, 7, 1, 1); rect('#fffefa', 20, 8, 1, 1);
      rect('#4f8d62', 7, 13, 18, 2); rect('#f8eec2', 8, 15, 16, 2); rect('#8b4a24', 7, 17, 18, 4);
      rect('#c18041', 8, 21, 16, 4); rect('#7b3f22', 10, 24, 12, 1);
    },
    spaghetti: () => {
      plate();
      rect('#c18041', 10, 9, 13, 9); rect('#f5d87a', 9, 8, 14, 10);
      rect('#f8eec2', 11, 9, 10, 8); rect('#c18041', 12, 10, 8, 1); rect('#c18041', 11, 13, 11, 1); rect('#c18041', 13, 16, 7, 1);
      rect('#e6533f', 18, 11, 3, 3); rect('#4f8d62', 14, 10, 2, 2); rect('#4f8d62', 21, 15, 2, 2);
    },
    cola: () => {
      shadow();
      rect('#40281c', 12, 6, 9, 19); rect('#5976ac', 13, 5, 7, 20);
      rect('#fffefa', 14, 6, 5, 2); rect('#c18041', 13, 11, 7, 6); rect('#6d3f22', 14, 13, 5, 2);
      rect('#dbe6ff', 15, 19, 3, 4); rect('#fffefa', 20, 9, 1, 12);
      rect('#40281c', 15, 3, 4, 2);
    },
    'ice cream': () => {
      shadow();
      rect('#9c5b1f', 13, 18, 7, 9); rect('#c18041', 14, 18, 5, 8); rect('#f8eec2', 15, 20, 1, 5); rect('#f8eec2', 18, 20, 1, 5);
      rect('#db918f', 10, 10, 12, 7); rect('#f6b5b4', 12, 8, 8, 5);
      rect('#fffefa', 11, 6, 10, 6); rect('#dbe6ff', 15, 5, 5, 3); rect('#e6533f', 17, 4, 2, 2);
    },
    pizza: () => {
      shadow();
      rect('#9c5b1f', 7, 7, 18, 17); rect('#c18041', 8, 8, 16, 15);
      rect('#f8eec2', 9, 9, 14, 12); rect('#e6533f', 11, 11, 3, 3); rect('#e6533f', 18, 12, 3, 3); rect('#e6533f', 15, 17, 3, 3);
      rect('#4f8d62', 13, 15, 2, 2); rect('#4f8d62', 21, 18, 1, 2); rect('#fffefa', 10, 10, 1, 1);
    },
    ramen: () => {
      plate();
      rect('#9c5b1f', 8, 14, 17, 6); rect('#fffefa', 7, 11, 19, 7);
      rect('#f5d87a', 9, 12, 15, 4); rect('#c18041', 9, 15, 15, 2);
      rect('#fffefa', 11, 10, 5, 5); rect('#f8eec2', 12, 11, 3, 3); rect('#4f8d62', 19, 10, 4, 4); rect('#e6533f', 17, 13, 2, 2);
    },
    coffee: () => {
      shadow();
      rect('#a89f93', 8, 12, 16, 10); rect('#fffefa', 7, 10, 17, 11);
      rect('#c18041', 9, 12, 12, 6); rect('#6d3f22', 10, 13, 10, 3);
      rect('#dbe6ff', 23, 13, 4, 5); rect('#fffefa', 24, 14, 2, 3);
      rect('#a89f93', 12, 5, 1, 4); rect('#a89f93', 16, 4, 1, 5); rect('#a89f93', 20, 5, 1, 4);
    },
    cake: () => {
      shadow();
      rect('#c18041', 8, 13, 17, 10); rect('#f8eec2', 8, 11, 17, 10);
      rect('#db918f', 8, 9, 17, 4); rect('#fffefa', 10, 15, 13, 3); rect('#f8eec2', 10, 19, 13, 2);
      rect('#e6533f', 15, 6, 3, 3); rect('#fffefa', 16, 5, 1, 1); rect('#db918f', 22, 12, 2, 10);
    }
  };
  (draw[kind] || draw.cake)();
  return canvas.toDataURL('image/png');
}

function makeGatheringSprite(kind = 'cake') {
  const canvas = document.createElement('canvas');
  const scale = 2;
  const unit = 64;
  canvas.width = unit * scale;
  canvas.height = unit * scale;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.scale(scale, scale);
  const px = (color, x, y, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const box = px;
  const outline = '#4a3324';
  const deep = '#6d3f22';
  const cream = '#fffefa';
  const plate = () => {
    box('rgba(35, 36, 42, 0.2)', 12, 53, 40, 4);
    box('#bfc7cf', 13, 48, 38, 6);
    box(cream, 10, 43, 44, 8);
    box('#dbe6ff', 16, 48, 32, 2);
    box('#a89f93', 15, 51, 34, 2);
  };
  const sparkle = () => {
    box('#fff8b7', 8, 9, 2, 6); box('#fff8b7', 6, 11, 6, 2);
    box('#fff8b7', 53, 15, 2, 5); box('#fff8b7', 51, 17, 6, 2);
  };
  const draw = {
    salad: () => {
      plate(); sparkle();
      box(outline, 17, 18, 31, 22); box('#315a39', 18, 17, 29, 22);
      box('#5fa663', 16, 16, 32, 23); box('#8ed06f', 18, 14, 10, 9); box('#72bf58', 31, 13, 12, 10);
      box('#4f8d62', 22, 27, 19, 8); box('#397a49', 17, 25, 8, 8); box('#82c86b', 40, 23, 7, 8);
      box('#e6533f', 25, 21, 6, 6); box('#e6533f', 39, 25, 6, 6); box('#e6533f', 31, 32, 5, 5);
      box(cream, 33, 19, 7, 7); box(cream, 21, 31, 7, 6); box('#f8eec2', 42, 33, 4, 4);
      box('#fffefa', 26, 22, 2, 2); box('#fffefa', 40, 26, 2, 2);
    },
    hamburger: () => {
      box('rgba(35, 36, 42, 0.22)', 14, 51, 38, 5);
      box(outline, 13, 20, 39, 27);
      box('#c18041', 15, 16, 35, 10); box('#f0bf68', 19, 14, 27, 6); box('#f8eec2', 23, 15, 3, 2); box('#f8eec2', 31, 14, 3, 2); box('#f8eec2', 40, 16, 2, 2);
      box('#4f8d62', 13, 28, 39, 4); box('#7ac45b', 16, 27, 8, 3); box('#f8eec2', 15, 32, 35, 4);
      box('#8b4a24', 13, 36, 39, 8); box('#6d3f22', 15, 39, 35, 3); box('#db918f', 17, 34, 31, 2);
      box('#c18041', 15, 45, 35, 8); box('#9c5b1f', 20, 51, 25, 2);
    },
    spaghetti: () => {
      plate();
      box(outline, 17, 19, 31, 22); box('#c18041', 18, 18, 29, 22);
      box('#f8eec2', 17, 17, 30, 22); box('#f5d87a', 20, 15, 24, 20);
      box('#c18041', 21, 19, 20, 2); box('#c18041', 19, 25, 25, 2); box('#c18041', 22, 31, 20, 2); box('#c18041', 27, 36, 12, 2);
      box('#e6533f', 38, 22, 6, 6); box('#e6533f', 25, 29, 5, 5); box('#4f8d62', 31, 19, 4, 4); box('#4f8d62', 43, 33, 3, 4);
      box('#a89f93', 47, 13, 2, 24); box('#d8d2c5', 48, 12, 6, 2); box('#d8d2c5', 48, 16, 5, 2);
    },
    cola: () => {
      box('rgba(35, 36, 42, 0.2)', 20, 54, 25, 4);
      box(outline, 23, 9, 19, 45); box('#5976ac', 25, 8, 15, 45);
      box(cream, 27, 10, 11, 4); box('#c18041', 25, 24, 15, 14); box('#6d3f22', 27, 28, 11, 5);
      box('#dbe6ff', 29, 42, 7, 8); box('#fffefa', 38, 16, 2, 30); box('#9bb9e0', 27, 15, 3, 24);
      box(outline, 28, 4, 10, 4); box('#db918f', 38, 0, 3, 15); box(cream, 39, 0, 2, 15);
    },
    'ice cream': () => {
      box('rgba(35, 36, 42, 0.2)', 19, 55, 27, 4);
      box(outline, 24, 39, 17, 20); box('#c18041', 26, 39, 13, 18); box('#f8eec2', 28, 42, 3, 12); box('#f8eec2', 35, 42, 3, 12);
      box('#db918f', 18, 22, 28, 16); box('#f6b5b4', 22, 18, 20, 12); box('#fffefa', 20, 13, 24, 13); box('#dbe6ff', 29, 10, 12, 8);
      box('#e6533f', 34, 7, 5, 5); box('#fffefa', 36, 7, 2, 2);
    },
    pizza: () => {
      box('rgba(35, 36, 42, 0.22)', 13, 53, 40, 4);
      box(outline, 13, 13, 39, 38); box('#9c5b1f', 15, 14, 35, 35); box('#c18041', 17, 16, 31, 31);
      box('#f8eec2', 19, 18, 27, 25); box('#e6533f', 23, 23, 7, 7); box('#e6533f', 36, 25, 7, 7); box('#e6533f', 30, 36, 7, 7);
      box('#4f8d62', 28, 32, 4, 4); box('#4f8d62', 43, 37, 3, 4); box('#fffefa', 21, 20, 2, 2);
      box('#9c5b1f', 31, 17, 2, 29); box('#9c5b1f', 18, 31, 28, 2);
    },
    ramen: () => {
      plate();
      box(outline, 14, 29, 38, 15); box('#9c5b1f', 15, 30, 36, 12); box(cream, 13, 22, 40, 14);
      box('#f5d87a', 17, 24, 32, 8); box('#c18041', 17, 32, 32, 4);
      box(cream, 21, 18, 11, 11); box('#f8eec2', 23, 20, 7, 7); box('#4f8d62', 39, 18, 9, 9); box('#e6533f', 34, 26, 5, 5);
      box('#a89f93', 47, 12, 2, 22); box('#a89f93', 51, 13, 2, 21);
    },
    coffee: () => {
      box('rgba(35, 36, 42, 0.2)', 15, 53, 34, 4);
      box('#a89f93', 14, 25, 34, 22); box(cream, 13, 21, 35, 23); box('#c18041', 17, 26, 25, 13); box(deep, 19, 29, 21, 5);
      box('#dbe6ff', 47, 27, 8, 10); box(cream, 49, 29, 4, 6); box('#fffefa', 18, 23, 7, 2);
      box('#a89f93', 22, 10, 2, 8); box('#a89f93', 31, 8, 2, 10); box('#a89f93', 40, 11, 2, 8);
    },
    cake: () => {
      box('rgba(35, 36, 42, 0.2)', 13, 54, 39, 4);
      box(outline, 14, 24, 38, 27); box('#c18041', 16, 34, 34, 15); box('#f8eec2', 16, 26, 34, 18);
      box('#db918f', 16, 21, 34, 8); box('#fffefa', 20, 33, 26, 6); box('#f8eec2', 20, 43, 26, 4); box('#db918f', 46, 25, 4, 24);
      box('#e6533f', 30, 13, 7, 7); box('#fffefa', 33, 13, 2, 2); box('#4f8d62', 35, 11, 4, 3);
      box('#fffefa', 18, 23, 5, 2); box('#fffefa', 26, 22, 4, 2);
    }
  };
  (draw[kind] || draw.cake)();
  return canvas.toDataURL('image/png');
}

function picnicSpot(index, total) {
  const columns = Math.ceil(Math.sqrt(Math.max(total, 1)));
  const row = Math.floor(index / columns);
  const col = index % columns;
  return {
    x: 18 + (col + 0.35) * (64 / columns),
    y: 18 + (row + 0.35) * (58 / Math.ceil(total / columns || 1)),
    rotate: ((index * 47) % 28) - 14
  };
}

function groupBy(items, key) {
  return items.reduce((map, item) => {
    map[item[key]] = map[item[key]] || [];
    map[item[key]].push(item);
    return map;
  }, {});
}

function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' });
}

function averageRating(posts) {
  if (!posts.length) return 'No meals yet';
  const average = posts.reduce((sum, post) => sum + Number(post.rating || 0), 0) / posts.length;
  if (average >= 4.5) return 'High Quality';
  if (average >= 3.5) return 'Lovely';
  if (average >= 2.5) return 'Cozy';
  return 'New Notes';
}

createRoot(document.getElementById('root')).render(<App />);
