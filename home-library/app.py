from flask import Flask, render_template, request, redirect, url_for, flash, send_from_directory, session, jsonify, abort
import sqlite3
import os
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
from functools import wraps
from PIL import Image
import openpyxl
import zipfile
import shutil
import threading
import time

app = Flask(__name__)
app.secret_key = 'change-this-secret-key'

# Folders
UPLOAD_FOLDER = 'static/uploads'
BOOK_IMAGES_FOLDER = os.path.join(UPLOAD_FOLDER, 'books')
LOGO_FOLDER = os.path.join(UPLOAD_FOLDER, 'logo')
PDF_FOLDER = os.path.join(UPLOAD_FOLDER, 'pdfs')

# Ensure folders
os.makedirs(BOOK_IMAGES_FOLDER, exist_ok=True)
os.makedirs(LOGO_FOLDER, exist_ok=True)
os.makedirs(PDF_FOLDER, exist_ok=True)
os.makedirs('backups', exist_ok=True)

ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}
ALLOWED_PDF_EXTENSIONS = {'pdf'}

def allowed_file(filename, allowed):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed

def get_db():
    conn = sqlite3.connect('database.db')
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cur = conn.cursor()
    # Books table
    cur.execute("""
        CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT,
            personal_book_number TEXT,
            isbn TEXT,
            publisher TEXT,
            publication_date TEXT,
            primary_genre TEXT,
            sub_genre TEXT,
            pages INTEGER,
            language TEXT,
            description TEXT,
            summary TEXT,
            rack_section TEXT,
            shelf_number TEXT,
            position TEXT,
            location_description TEXT,
            notes TEXT,
            image_filename TEXT,
            created_at TEXT
        )
    """)
    # PDF Books table
    cur.execute("""
        CREATE TABLE IF NOT EXISTS pdf_books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT,
            personal_book_number TEXT,
            isbn TEXT,
            publisher TEXT,
            publication_date TEXT,
            primary_genre TEXT,
            sub_genre TEXT,
            pages INTEGER,
            language TEXT,
            description TEXT,
            summary TEXT,
            cover_image TEXT,
            filename TEXT NOT NULL,
            created_at TEXT
        )
    """)
    # Comments table
    cur.execute("""
        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content_type TEXT NOT NULL, -- 'book' or 'pdf'
            content_id INTEGER NOT NULL,
            author TEXT,
            text TEXT NOT NULL,
            created_at TEXT
        )
    """)
    # Admins
    cur.execute("""
        CREATE TABLE IF NOT EXISTS admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            full_name TEXT,
            email TEXT,
            phone TEXT,
            bio TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Add new columns to existing admins table if they don't exist
    try:
        cur.execute("ALTER TABLE admins ADD COLUMN full_name TEXT")
    except:
        pass
    try:
        cur.execute("ALTER TABLE admins ADD COLUMN email TEXT")
    except:
        pass
    try:
        cur.execute("ALTER TABLE admins ADD COLUMN phone TEXT")
    except:
        pass
    try:
        cur.execute("ALTER TABLE admins ADD COLUMN bio TEXT")
    except:
        pass
    try:
        cur.execute("ALTER TABLE admins ADD COLUMN created_at TEXT DEFAULT CURRENT_TIMESTAMP")
    except:
        pass
    
    conn.commit()
    # Seed default admin if none
    admin = cur.execute("SELECT id FROM admins LIMIT 1").fetchone()
    if not admin:
        cur.execute("INSERT INTO admins (username, password_hash) VALUES (?,?)",
                    ('admin', generate_password_hash('admin123')))
        conn.commit()
    conn.close()

init_db()

# Context helpers
@app.context_processor
def inject_helpers():
    def logo_exists():
        return os.path.exists(os.path.join(LOGO_FOLDER, 'logo.png'))
    return dict(logo_exists=logo_exists)

# Auth
def require_admin(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('admin'):
            flash('Admin login required.')
            return redirect(url_for('login', next=request.path))
        return f(*args, **kwargs)
    return decorated

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = (request.form.get('username') or '').strip()
        password = request.form.get('password') or ''
        conn = get_db()
        admin = conn.execute("SELECT * FROM admins WHERE username=?", (username,)).fetchone()
        conn.close()
        if admin and check_password_hash(admin['password_hash'], password):
            session['admin'] = True
            session['username'] = username
            flash('Logged in successfully.')
            return redirect(request.args.get('next') or url_for('index'))
        flash('Invalid credentials.')
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.clear()
    flash('Logged out.')
    return redirect(url_for('index'))

# Admin Profile Management
@app.route('/admin/profile')
@require_admin
def admin_profile():
    conn = get_db()
    admin = conn.execute("SELECT * FROM admins WHERE username = ?", (session['username'],)).fetchone()
    conn.close()
    return render_template('admin_profile.html', admin=admin)

@app.route('/admin/profile/update', methods=['POST'])
@require_admin
def update_admin_profile():
    conn = get_db()
    
    # Get form data
    full_name = request.form.get('full_name', '').strip()
    email = request.form.get('email', '').strip()
    phone = request.form.get('phone', '').strip()
    bio = request.form.get('bio', '').strip()
    
    # Update admin profile
    conn.execute("""
        UPDATE admins SET 
            full_name = ?, 
            email = ?, 
            phone = ?, 
            bio = ?
        WHERE username = ?
    """, (full_name, email, phone, bio, session['username']))
    
    conn.commit()
    conn.close()
    
    flash('Profile updated successfully!')
    return redirect(url_for('admin_profile'))

@app.route('/admin/change-password', methods=['GET', 'POST'])
@require_admin
def change_password():
    if request.method == 'POST':
        current_password = request.form.get('current_password', '')
        new_password = request.form.get('new_password', '')
        confirm_password = request.form.get('confirm_password', '')
        
        if not current_password or not new_password or not confirm_password:
            flash('All fields are required.')
            return redirect(url_for('change_password'))
        
        if new_password != confirm_password:
            flash('New passwords do not match.')
            return redirect(url_for('change_password'))
        
        if len(new_password) < 6:
            flash('New password must be at least 6 characters long.')
            return redirect(url_for('change_password'))
        
        conn = get_db()
        admin = conn.execute("SELECT * FROM admins WHERE username = ?", (session['username'],)).fetchone()
        
        if not admin or not check_password_hash(admin['password_hash'], current_password):
            flash('Current password is incorrect.')
            conn.close()
            return redirect(url_for('change_password'))
        
        # Update password
        new_password_hash = generate_password_hash(new_password)
        conn.execute("UPDATE admins SET password_hash = ? WHERE username = ?", 
                    (new_password_hash, session['username']))
        conn.commit()
        conn.close()
        
        flash('Password changed successfully!')
        return redirect(url_for('admin_profile'))
    
    return render_template('change_password.html')

# Home / Books
@app.route('/')
def index():
    q = (request.args.get('q') or '').strip().lower()
    genre = (request.args.get('genre') or '').strip().lower()
    rack = (request.args.get('rack') or '').strip().lower()
    conn = get_db()
    rows = conn.execute("SELECT * FROM books ORDER BY created_at DESC").fetchall()
    conn.close()
    books = []
    for r in rows:
        if q:
            if not (
                (r['title'] or '').lower().find(q) != -1 or
                (r['author'] or '').lower().find(q) != -1 or
                (r['primary_genre'] or '').lower().find(q) != -1 or
                (r['personal_book_number'] or '').lower().find(q) != -1
            ):
                continue
        if genre and genre != 'all':
            if (r['primary_genre'] or '').lower() != genre:
                continue
        if rack and rack != 'all':
            if (r['rack_section'] or '').lower() != rack:
                continue
        books.append(r)
    # Build distinct filters
    conn = get_db()
    genres = [g['primary_genre'] for g in conn.execute("SELECT DISTINCT primary_genre FROM books WHERE primary_genre IS NOT NULL AND primary_genre != ''").fetchall()]
    racks = [g['rack_section'] for g in conn.execute("SELECT DISTINCT rack_section FROM books WHERE rack_section IS NOT NULL AND rack_section != ''").fetchall()]
    conn.close()
    return render_template('index.html', books=books, genres=genres, racks=racks)

@app.route('/book/<int:book_id>')
def book_detail(book_id):
    conn = get_db()
    book = conn.execute("SELECT * FROM books WHERE id=?", (book_id,)).fetchone()
    comments = conn.execute("SELECT * FROM comments WHERE content_type='book' AND content_id=? ORDER BY created_at DESC", (book_id,)).fetchall()
    conn.close()
    if not book:
        abort(404)
    return render_template('book_detail.html', book=book, comments=comments)

@app.route('/book/add', methods=['GET', 'POST'])
@require_admin
def add_book():
    if request.method == 'POST':
        data = request.form
        file = request.files.get('cover_image')
        filename = None
        if file and allowed_file(file.filename, ALLOWED_IMAGE_EXTENSIONS):
            filename = secure_filename(f"{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{file.filename}")
            path = os.path.join(BOOK_IMAGES_FOLDER, filename)
            file.save(path)
            try:
                img = Image.open(path)
                img.thumbnail((900, 900))
                img.save(path)
            except Exception:
                pass
        conn = get_db()
        conn.execute("""
            INSERT INTO books (title, author, personal_book_number, isbn, publisher, publication_date,
                               primary_genre, sub_genre, pages, language, description, summary,
                               rack_section, shelf_number, position, location_description, notes,
                               image_filename, created_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """, (
            data.get('title'), data.get('author'), data.get('personal_book_number'), data.get('isbn'),
            data.get('publisher'), data.get('publication_date'), data.get('primary_genre'), data.get('sub_genre'),
            int(data.get('pages') or 0), data.get('language'), data.get('description'), data.get('summary'),
            data.get('rack_section'), data.get('shelf_number'), data.get('position'), data.get('location_description'),
            data.get('notes'), filename, datetime.utcnow().isoformat()
        ))
        conn.commit()
        conn.close()
        flash('Book added.')
        return redirect(url_for('index'))
    return render_template('add_book.html')

@app.route('/book/<int:book_id>/edit', methods=['GET', 'POST'])
@require_admin
def edit_book(book_id):
    conn = get_db()
    book = conn.execute("SELECT * FROM books WHERE id=?", (book_id,)).fetchone()
    if not book:
        conn.close()
        abort(404)
    if request.method == 'POST':
        data = request.form
        file = request.files.get('cover_image')
        filename = book['image_filename']
        if file and allowed_file(file.filename, ALLOWED_IMAGE_EXTENSIONS):
            # delete old
            if filename:
                old_path = os.path.join(BOOK_IMAGES_FOLDER, filename)
                if os.path.exists(old_path):
                    try:
                        os.remove(old_path)
                    except Exception:
                        pass
            filename = secure_filename(f"{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{file.filename}")
            path = os.path.join(BOOK_IMAGES_FOLDER, filename)
            file.save(path)
            try:
                img = Image.open(path)
                img.thumbnail((900, 900))
                img.save(path)
            except Exception:
                pass
        conn.execute("""
            UPDATE books SET
                title=?, author=?, personal_book_number=?, isbn=?, publisher=?, publication_date=?,
                primary_genre=?, sub_genre=?, pages=?, language=?, description=?, summary=?,
                rack_section=?, shelf_number=?, position=?, location_description=?, notes=?,
                image_filename=?
            WHERE id=?
        """, (
            data.get('title'), data.get('author'), data.get('personal_book_number'), data.get('isbn'),
            data.get('publisher'), data.get('publication_date'), data.get('primary_genre'), data.get('sub_genre'),
            int(data.get('pages') or 0), data.get('language'), data.get('description'), data.get('summary'),
            data.get('rack_section'), data.get('shelf_number'), data.get('position'), data.get('location_description'),
            data.get('notes'), filename, book_id
        ))
        conn.commit()
        conn.close()
        flash('Book updated.')
        return redirect(url_for('book_detail', book_id=book_id))
    conn.close()
    return render_template('edit_book.html', book=book)

@app.route('/book/<int:book_id>/delete', methods=['POST'])
@require_admin
def delete_book(book_id):
    conn = get_db()
    book = conn.execute("SELECT * FROM books WHERE id=?", (book_id,)).fetchone()
    if not book:
        conn.close()
        abort(404)
    if book['image_filename']:
        path = os.path.join(BOOK_IMAGES_FOLDER, book['image_filename'])
        if os.path.exists(path):
            try:
                os.remove(path)
            except Exception:
                pass
    conn.execute("DELETE FROM books WHERE id=?", (book_id,))
    conn.execute("DELETE FROM comments WHERE content_type='book' AND content_id=?", (book_id,))
    conn.commit()
    conn.close()
    flash('Book deleted.')
    return redirect(url_for('index'))

# Comments
@app.route('/comment', methods=['POST'])
def post_comment():
    content_type = request.form.get('content_type')
    content_id = int(request.form.get('content_id') or 0)
    author = (request.form.get('author') or 'Guest').strip()[:64]
    text = (request.form.get('text') or '').strip()
    if content_type not in ('book', 'pdf') or not content_id or not text:
        flash('Invalid comment.')
        return redirect(request.referrer or url_for('index'))
    conn = get_db()
    conn.execute("INSERT INTO comments (content_type, content_id, author, text, created_at) VALUES (?,?,?,?,?)",
                 (content_type, content_id, author, text, datetime.utcnow().isoformat()))
    conn.commit()
    conn.close()
    flash('Comment posted.')
    return redirect(request.referrer or url_for('index'))

# Logo upload
@app.route('/upload_logo', methods=['GET', 'POST'])
@require_admin
def upload_logo():
    if request.method == 'POST':
        file = request.files.get('logo')
        if not file or not allowed_file(file.filename, ALLOWED_IMAGE_EXTENSIONS):
            flash('Select a valid image.')
            return redirect(url_for('upload_logo'))
        filename = 'logo.png'
        path = os.path.join(LOGO_FOLDER, filename)
        file.save(path)
        try:
            img = Image.open(path)
            img.thumbnail((256, 256))
            img.save(path)
        except Exception:
            pass
        flash('Logo updated.')
        return redirect(url_for('index'))
    return render_template('upload_logo.html')

# Excel import
@app.route('/import_excel', methods=['GET', 'POST'])
@require_admin
def import_excel():
    if request.method == 'POST':
        f = request.files.get('excel_file')
        if not f or not f.filename.lower().endswith(('.xlsx', '.xlsm', '.xltx', '.xltm')):
            flash('Upload a valid Excel file.')
            return redirect(url_for('import_excel'))
        tmp = os.path.join('static', f"import_{int(time.time())}.xlsx")
        f.save(tmp)
        try:
            wb = openpyxl.load_workbook(tmp)
            ws = wb.active
            headers = [str(c.value).strip().lower() if c.value else '' for c in next(ws.iter_rows(min_row=1, max_row=1))[0:]]
            mapping = {h: i for i, h in enumerate(headers)}
            required = ['title']
            for r in required:
                if r not in mapping:
                    flash('Excel must contain a Title column.')
                    return redirect(url_for('import_excel'))
            conn = get_db()
            for row in ws.iter_rows(min_row=2):
                def val(name):
                    idx = mapping.get(name)
                    if idx is None: return None
                    v = row[idx].value
                    return v if v is None else str(v)
                conn.execute("""
                    INSERT INTO books (title, author, personal_book_number, isbn, publisher, publication_date,
                                       primary_genre, sub_genre, pages, language, description, summary,
                                       rack_section, shelf_number, position, location_description, notes,
                                       image_filename, created_at)
                    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                """, (
                    val('title'), val('author'), val('personal book number') or val('personal_book_number'),
                    val('isbn'), val('publisher'), val('publication date') or val('publication_date'),
                    val('primary genre') or val('primary_genre'), val('sub genre') or val('sub_genre'),
                    int((val('pages') or '0').split('.')[0]), val('language'),
                    val('description'), val('summary'),
                    val('rack section') or val('rack_section'), val('shelf number') or val('shelf_number'),
                    val('position'), val('location description') or val('location_description'),
                    None, None, datetime.utcnow().isoformat()
                ))
            conn.commit()
            conn.close()
            flash('Books imported.')
        except Exception as e:
            flash(f'Import error: {e}')
        finally:
            try:
                os.remove(tmp)
            except Exception:
                pass
        return redirect(url_for('index'))
    return render_template('import_excel.html')

# Rack Management
@app.route('/rack-management')
def rack_management():
    conn = get_db()
    books = conn.execute("SELECT * FROM books WHERE rack_section IS NOT NULL AND rack_section != '' ORDER BY rack_section, shelf_number, position").fetchall()
    conn.close()
    
    # Group books by rack
    rack_groups = {}
    rack_stats = {}
    
    for book in books:
        rack = book['rack_section']
        if rack not in rack_groups:
            rack_groups[rack] = []
            rack_stats[rack] = 0
        rack_groups[rack].append(book)
        rack_stats[rack] += 1
    
    return render_template('rack_management.html', rack_groups=rack_groups, rack_stats=rack_stats)

# Backups (exclude PDFs)
def create_backup_zip():
    ts = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
    zip_path = os.path.join('backups', f'backup_{ts}.zip')
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
        if os.path.exists('database.db'):
            z.write('database.db', arcname='database.db')
        # include images and logo, exclude pdfs
        for root, dirs, files in os.walk(UPLOAD_FOLDER):
            if root.startswith(PDF_FOLDER):
                continue
            for name in files:
                full = os.path.join(root, name)
                arc = os.path.relpath(full, '.')
                z.write(full, arcname=arc)
    return zip_path

@app.route('/backup_restore', methods=['GET', 'POST'])
@require_admin
def backup_restore():
    backups = []
    for f in sorted(os.listdir('backups')):
        if f.endswith('.zip'):
            p = os.path.join('backups', f)
            backups.append({'name': f, 'size': os.path.getsize(p), 'path': f})
    return render_template('backup_restore.html', backups=backups)

@app.route('/backup_now', methods=['POST'])
@require_admin
def backup_now():
    path = create_backup_zip()
    flash(f'Backup created: {os.path.basename(path)}')
    return redirect(url_for('backup_restore'))

@app.route('/download_backup/<name>')
@require_admin
def download_backup(name):
    return send_from_directory('backups', name, as_attachment=True)

@app.route('/restore_backup', methods=['POST'])
@require_admin
def restore_backup():
    f = request.files.get('backup_zip')
    if not f or not f.filename.endswith('.zip'):
        flash('Upload a .zip backup file.')
        return redirect(url_for('backup_restore'))
    tmp = os.path.join('backups', f'upload_{int(time.time())}.zip')
    f.save(tmp)
    try:
        with zipfile.ZipFile(tmp, 'r') as z:
            if 'database.db' in z.namelist():
                if os.path.exists('database.db'):
                    os.remove('database.db')
                z.extract('database.db', '.')
            for member in z.namelist():
                if member.startswith('static/uploads/pdfs/'):
                    continue
                z.extract(member, '.')
        flash('Backup restored (PDFs excluded as designed).')
        init_db()
    except Exception as e:
        flash(f'Restore error: {e}')
    finally:
        try:
            os.remove(tmp)
        except Exception:
            pass
    return redirect(url_for('backup_restore'))

# PDF Library
@app.route('/pdf-library')
def pdf_library():
    conn = get_db()
    pdfs = conn.execute("SELECT * FROM pdf_books ORDER BY created_at DESC").fetchall()
    conn.close()
    return render_template('pdf_library.html', pdf_books=pdfs)

@app.route('/pdf/add', methods=['GET', 'POST'])
@require_admin
def add_pdf_book():
    if request.method == 'POST':
        data = request.form
        cover = request.files.get('cover_image')
        pdf = request.files.get('pdf_file')
        if not pdf or not allowed_file(pdf.filename, ALLOWED_PDF_EXTENSIONS):
            flash('Select a valid PDF file.')
            return redirect(url_for('add_pdf_book'))
        pdf_name = secure_filename(f"{int(time.time())}_{pdf.filename}")
        pdf.save(os.path.join(PDF_FOLDER, pdf_name))
        cover_name = None
        if cover and allowed_file(cover.filename, ALLOWED_IMAGE_EXTENSIONS):
            cover_name = secure_filename(f"{int(time.time())}_{cover.filename}")
            cover_path = os.path.join(BOOK_IMAGES_FOLDER, cover_name)
            cover.save(cover_path)
            try:
                img = Image.open(cover_path)
                img.thumbnail((900, 900))
                img.save(cover_path)
            except Exception:
                pass
        conn = get_db()
        conn.execute("""
            INSERT INTO pdf_books (title, author, personal_book_number, isbn, publisher, publication_date,
                                   primary_genre, sub_genre, pages, language, description, summary,
                                   cover_image, filename, created_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """, (
            data.get('title'), data.get('author'), data.get('personal_book_number'), data.get('isbn'),
            data.get('publisher'), data.get('publication_date'), data.get('primary_genre'), data.get('sub_genre'),
            int(data.get('pages') or 0), data.get('language'), data.get('description'), data.get('summary'),
            cover_name, pdf_name, datetime.utcnow().isoformat()
        ))
        conn.commit()
        conn.close()
        flash('PDF book uploaded.')
        return redirect(url_for('pdf_library'))
    return render_template('add_pdf_book.html')

@app.route('/pdf/<int:pdf_id>/edit', methods=['GET', 'POST'])
@require_admin
def edit_pdf(pdf_id):
    conn = get_db()
    pdf = conn.execute("SELECT * FROM pdf_books WHERE id=?", (pdf_id,)).fetchone()
    if not pdf:
        conn.close()
        abort(404)
    if request.method == 'POST':
        data = request.form
        cover = request.files.get('cover_image')
        pdf_file = request.files.get('pdf_file')
        cover_name = pdf['cover_image']
        pdf_name = pdf['filename']
        if cover and allowed_file(cover.filename, ALLOWED_IMAGE_EXTENSIONS):
            if cover_name:
                old = os.path.join(BOOK_IMAGES_FOLDER, cover_name)
                if os.path.exists(old):
                    try: os.remove(old)
                    except Exception: pass
            cover_name = secure_filename(f"{int(time.time())}_{cover.filename}")
            cover_path = os.path.join(BOOK_IMAGES_FOLDER, cover_name)
            cover.save(cover_path)
            try:
                img = Image.open(cover_path)
                img.thumbnail((900, 900))
                img.save(cover_path)
            except Exception:
                pass
        if pdf_file and allowed_file(pdf_file.filename, ALLOWED_PDF_EXTENSIONS):
            if pdf_name:
                old = os.path.join(PDF_FOLDER, pdf_name)
                if os.path.exists(old):
                    try: os.remove(old)
                    except Exception: pass
            pdf_name = secure_filename(f"{int(time.time())}_{pdf_file.filename}")
            pdf_file.save(os.path.join(PDF_FOLDER, pdf_name))
        conn.execute("""
            UPDATE pdf_books SET
                title=?, author=?, personal_book_number=?, isbn=?, publisher=?, publication_date=?,
                primary_genre=?, sub_genre=?, pages=?, language=?, description=?, summary=?,
                cover_image=?, filename=?
            WHERE id=?
        """, (
            data.get('title'), data.get('author'), data.get('personal_book_number'), data.get('isbn'),
            data.get('publisher'), data.get('publication_date'), data.get('primary_genre'), data.get('sub_genre'),
            int(data.get('pages') or 0), data.get('language'), data.get('description'), data.get('summary'),
            cover_name, pdf_name, pdf_id
        ))
        conn.commit()
        conn.close()
        flash('PDF book updated.')
        return redirect(url_for('pdf_library'))
    conn.close()
    return render_template('add_pdf_book.html', pdf=pdf)

@app.route('/pdf/<int:pdf_id>/delete', methods=['POST'])
@require_admin
def delete_pdf(pdf_id):
    conn = get_db()
    pdf = conn.execute("SELECT * FROM pdf_books WHERE id=?", (pdf_id,)).fetchone()
    if not pdf:
        conn.close()
        abort(404)
    if pdf['cover_image']:
        p = os.path.join(BOOK_IMAGES_FOLDER, pdf['cover_image'])
        if os.path.exists(p):
            try: os.remove(p)
            except Exception: pass
    if pdf['filename']:
        p = os.path.join(PDF_FOLDER, pdf['filename'])
        if os.path.exists(p):
            try: os.remove(p)
            except Exception: pass
    conn.execute("DELETE FROM pdf_books WHERE id=?", (pdf_id,))
    conn.execute("DELETE FROM comments WHERE content_type='pdf' AND content_id=?", (pdf_id,))
    conn.commit()
    conn.close()
    flash('PDF book deleted.')
    return redirect(url_for('pdf_library'))

@app.route('/pdf-reader/<int:pdf_id>')
def pdf_reader(pdf_id):
    conn = get_db()
    pdf = conn.execute("SELECT * FROM pdf_books WHERE id=?", (pdf_id,)).fetchone()
    comments = conn.execute("SELECT * FROM comments WHERE content_type='pdf' AND content_id=? ORDER BY created_at DESC", (pdf_id,)).fetchall()
    conn.close()
    if not pdf:
        abort(404)
    return render_template('pdf_reader.html', pdf=pdf, comments=comments)

# API for JS
@app.route('/api/book/<int:book_id>')
def api_book(book_id):
    conn = get_db()
    r = conn.execute("SELECT * FROM books WHERE id=?", (book_id,)).fetchone()
    conn.close()
    if not r:
        return jsonify({'error': 'not found'}), 404
    return jsonify(dict(r))

@app.route('/api/pdf/<int:pdf_id>')
def api_pdf(pdf_id):
    conn = get_db()
    r = conn.execute("SELECT * FROM pdf_books WHERE id=?", (pdf_id,)).fetchone()
    conn.close()
    if not r:
        return jsonify({'error': 'not found'}), 404
    return jsonify(dict(r))

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)