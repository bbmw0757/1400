import sqlite3
import hashlib
import datetime
import os

class Database:
    def __init__(self, db_name='delivery_app.db'):
        self.db_name = db_name
        self.init_database()
    
    def get_connection(self):
        """إنشاء اتصال بقاعدة البيانات"""
        return sqlite3.connect(self.db_name)
    
    def init_database(self):
        """إنشاء الجداول الأساسية"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        # جدول العملاء
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS customers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                phone TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                address TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # جدول الطلبات
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_id INTEGER,
                customer_name TEXT NOT NULL,
                customer_phone TEXT NOT NULL,
                customer_address TEXT NOT NULL,
                order_details TEXT NOT NULL,
                status TEXT DEFAULT 'pending',
                delivery_person_id INTEGER,
                total_amount REAL DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (customer_id) REFERENCES customers (id),
                FOREIGN KEY (delivery_person_id) REFERENCES delivery_persons (id)
            )
        ''')
        
        # جدول الموصلين
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS delivery_persons (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT UNIQUE NOT NULL,
                email TEXT,
                vehicle_type TEXT,
                license_number TEXT,
                status TEXT DEFAULT 'available',
                rating REAL DEFAULT 0,
                total_deliveries INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # جدول المديرين
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS admins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                email TEXT,
                role TEXT DEFAULT 'admin',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # جدول أكواد التحقق
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS verification_codes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL,
                code TEXT NOT NULL,
                expires_at TIMESTAMP NOT NULL,
                used BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # جدول الإعدادات
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS settings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                setting_key TEXT UNIQUE NOT NULL,
                setting_value TEXT NOT NULL,
                description TEXT,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        conn.commit()
        conn.close()
        
        # إنشاء مدير افتراضي
        self.create_default_admin()
    
    def create_default_admin(self):
        """إنشاء حساب مدير افتراضي"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        # التحقق من وجود مدير
        cursor.execute('SELECT COUNT(*) FROM admins')
        admin_count = cursor.fetchone()[0]
        
        if admin_count == 0:
            # إنشاء مدير افتراضي
            password_hash = self.hash_password('admin123')
            cursor.execute('''
                INSERT INTO admins (username, password_hash, email, role)
                VALUES (?, ?, ?, ?)
            ''', ('admin', password_hash, 'admin@delivery.com', 'super_admin'))
            conn.commit()
        
        conn.close()
    
    def hash_password(self, password):
        """تشفير كلمة المرور"""
        return hashlib.sha256(password.encode()).hexdigest()
    
    def verify_password(self, password, password_hash):
        """التحقق من كلمة المرور"""
        return self.hash_password(password) == password_hash
    
    # دوال العملاء
    def create_customer(self, name, email, phone, password, address=None):
        """إنشاء عميل جديد"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        try:
            password_hash = self.hash_password(password)
            cursor.execute('''
                INSERT INTO customers (name, email, phone, password_hash, address)
                VALUES (?, ?, ?, ?, ?)
            ''', (name, email, phone, password_hash, address))
            
            customer_id = cursor.lastrowid
            conn.commit()
            return {'success': True, 'customer_id': customer_id}
        
        except sqlite3.IntegrityError:
            return {'success': False, 'error': 'البريد الإلكتروني مستخدم بالفعل'}
        
        finally:
            conn.close()
    
    def authenticate_customer(self, email, password):
        """تسجيل دخول العميل"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, name, email, phone, password_hash, address
            FROM customers WHERE email = ?
        ''', (email,))
        
        customer = cursor.fetchone()
        conn.close()
        
        if customer and self.verify_password(password, customer[4]):
            return {
                'success': True,
                'customer': {
                    'id': customer[0],
                    'name': customer[1],
                    'email': customer[2],
                    'phone': customer[3],
                    'address': customer[5]
                }
            }
        
        return {'success': False, 'error': 'بيانات تسجيل الدخول غير صحيحة'}
    
    def get_customer(self, customer_id):
        """الحصول على بيانات العميل"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, name, email, phone, address, created_at
            FROM customers WHERE id = ?
        ''', (customer_id,))
        
        customer = cursor.fetchone()
        conn.close()
        
        if customer:
            return {
                'id': customer[0],
                'name': customer[1],
                'email': customer[2],
                'phone': customer[3],
                'address': customer[4],
                'created_at': customer[5]
            }
        
        return None
    
    # دوال الطلبات
    def create_order(self, customer_name, customer_phone, customer_address, order_details, customer_id=None):
        """إنشاء طلب جديد"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO orders (customer_id, customer_name, customer_phone, customer_address, order_details)
            VALUES (?, ?, ?, ?, ?)
        ''', (customer_id, customer_name, customer_phone, customer_address, order_details))
        
        order_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        return {'success': True, 'order_id': order_id}
    
    def get_orders(self, customer_id=None, status=None, limit=None):
        """الحصول على الطلبات"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        query = 'SELECT * FROM orders'
        params = []
        
        conditions = []
        if customer_id:
            conditions.append('customer_id = ?')
            params.append(customer_id)
        
        if status:
            conditions.append('status = ?')
            params.append(status)
        
        if conditions:
            query += ' WHERE ' + ' AND '.join(conditions)
        
        query += ' ORDER BY created_at DESC'
        
        if limit:
            query += ' LIMIT ?'
            params.append(limit)
        
        cursor.execute(query, params)
        orders = cursor.fetchall()
        conn.close()
        
        return [{
            'id': order[0],
            'customer_id': order[1],
            'customer_name': order[2],
            'customer_phone': order[3],
            'customer_address': order[4],
            'order_details': order[5],
            'status': order[6],
            'delivery_person_id': order[7],
            'total_amount': order[8],
            'created_at': order[9],
            'updated_at': order[10]
        } for order in orders]
    
    def update_order_status(self, order_id, status, delivery_person_id=None):
        """تحديث حالة الطلب"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        if delivery_person_id:
            cursor.execute('''
                UPDATE orders 
                SET status = ?, delivery_person_id = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ''', (status, delivery_person_id, order_id))
        else:
            cursor.execute('''
                UPDATE orders 
                SET status = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ''', (status, order_id))
        
        conn.commit()
        conn.close()
        
        return {'success': True}
    
    # دوال الموصلين
    def create_delivery_person(self, name, phone, email=None, vehicle_type=None, license_number=None):
        """إضافة موصل جديد"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute('''
                INSERT INTO delivery_persons (name, phone, email, vehicle_type, license_number)
                VALUES (?, ?, ?, ?, ?)
            ''', (name, phone, email, vehicle_type, license_number))
            
            delivery_person_id = cursor.lastrowid
            conn.commit()
            return {'success': True, 'delivery_person_id': delivery_person_id}
        
        except sqlite3.IntegrityError:
            return {'success': False, 'error': 'رقم الهاتف مستخدم بالفعل'}
        
        finally:
            conn.close()
    
    def get_delivery_persons(self, status=None):
        """الحصول على قائمة الموصلين"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        if status:
            cursor.execute('SELECT * FROM delivery_persons WHERE status = ? ORDER BY name', (status,))
        else:
            cursor.execute('SELECT * FROM delivery_persons ORDER BY name')
        
        delivery_persons = cursor.fetchall()
        conn.close()
        
        return [{
            'id': dp[0],
            'name': dp[1],
            'phone': dp[2],
            'email': dp[3],
            'vehicle_type': dp[4],
            'license_number': dp[5],
            'status': dp[6],
            'rating': dp[7],
            'total_deliveries': dp[8],
            'created_at': dp[9],
            'updated_at': dp[10]
        } for dp in delivery_persons]
    
    def update_delivery_person_status(self, delivery_person_id, status):
        """تحديث حالة الموصل"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            UPDATE delivery_persons 
            SET status = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        ''', (status, delivery_person_id))
        
        conn.commit()
        conn.close()
        
        return {'success': True}
    
    # دوال المديرين
    def authenticate_admin(self, username, password):
        """تسجيل دخول المدير"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, username, password_hash, email, role
            FROM admins WHERE username = ?
        ''', (username,))
        
        admin = cursor.fetchone()
        conn.close()
        
        if admin and self.verify_password(password, admin[2]):
            return {
                'success': True,
                'admin': {
                    'id': admin[0],
                    'username': admin[1],
                    'email': admin[3],
                    'role': admin[4]
                }
            }
        
        return {'success': False, 'error': 'بيانات تسجيل الدخول غير صحيحة'}
    
    def get_statistics(self):
        """الحصول على إحصائيات النظام"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        # عدد العملاء
        cursor.execute('SELECT COUNT(*) FROM customers')
        total_customers = cursor.fetchone()[0]
        
        # عدد الطلبات
        cursor.execute('SELECT COUNT(*) FROM orders')
        total_orders = cursor.fetchone()[0]
        
        # عدد الطلبات المعلقة
        cursor.execute('SELECT COUNT(*) FROM orders WHERE status = "pending"')
        pending_orders = cursor.fetchone()[0]
        
        # عدد الموصلين
        cursor.execute('SELECT COUNT(*) FROM delivery_persons')
        total_delivery_persons = cursor.fetchone()[0]
        
        # عدد الموصلين المتاحين
        cursor.execute('SELECT COUNT(*) FROM delivery_persons WHERE status = "available"')
        available_delivery_persons = cursor.fetchone()[0]
        
        conn.close()
        
        return {
            'total_customers': total_customers,
            'total_orders': total_orders,
            'pending_orders': pending_orders,
            'total_delivery_persons': total_delivery_persons,
            'available_delivery_persons': available_delivery_persons
        }

# إنشاء مثيل من قاعدة البيانات
if __name__ == '__main__':
    db = Database()
    print("تم إنشاء قاعدة البيانات بنجاح!")
    print("بيانات المدير الافتراضي:")
    print("اسم المستخدم: admin")
    print("كلمة المرور: admin123")