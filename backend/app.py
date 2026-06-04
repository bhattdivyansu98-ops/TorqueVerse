import os
import json
import random
from datetime import datetime
from urllib.parse import quote_plus
from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from sqlalchemy import text
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
CORS(app)

# UPI Configuration for payment
UPI_PAYEE_ID = '9329462675@ptyes'
UPI_PAYEE_NAME = 'TorqueVerse Bookings'

# Database Configuration (SQLite)
BASE_DIR = os.path.abspath(os.path.dirname(__file__))

app.config['SQLALCHEMY_DATABASE_URI'] = (
    'sqlite:///' + os.path.join(BASE_DIR, 'torqueverse.db')
)

app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# ----------------- DATABASE MODELS -----------------

class User(db.Model):

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    name = db.Column(
        db.String(100),
        nullable=False
    )

    email = db.Column(
        db.String(120),
        unique=True,
        nullable=False
    )

    password = db.Column(
        db.String(200),
        nullable=False
    )

    phone_number = db.Column(
        db.String(15),
        nullable=False
    )


class Product(db.Model):

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    name = db.Column(
        db.String(120),
        nullable=False
    )

    price = db.Column(
        db.Integer,
        nullable=False
    )

    category = db.Column(
        db.String(50),
        nullable=False
    )

    image = db.Column(
        db.String(300),
        nullable=False
    )

    description = db.Column(
        db.Text,
        nullable=False
    )

    rating = db.Column(
        db.Float,
        default=4.5
    )


class Booking(db.Model):

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey('user.id'),
        nullable=False
    )

    product_id = db.Column(
        db.Integer,
        db.ForeignKey('product.id'),
        nullable=False
    )

    phone_number = db.Column(
        db.String(15),
        nullable=False
    )

    payment_method = db.Column(
        db.String(50),
        nullable=False,
        default='UPI'
    )

    transaction_id = db.Column(
        db.String(50),
        nullable=False
    )

    amount = db.Column(
        db.Integer,
        nullable=False
    )

    token_amount = db.Column(
        db.Integer,
        default=20
    )

    booking_type = db.Column(
        db.String(50),
        default='Test Drive'
    )

    status = db.Column(
        db.String(30),
        default='Confirmed'
    )

    booking_date = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    receipt = db.Column(
        db.Text,
        default='{}'
    )

def ensure_schema():
    try:
        user_columns = {row[1] for row in db.session.execute(text('PRAGMA table_info(user)')).fetchall()}
        booking_columns = {row[1] for row in db.session.execute(text('PRAGMA table_info(booking)')).fetchall()}

        if 'phone_number' not in user_columns:
            db.session.execute(text('ALTER TABLE user ADD COLUMN phone_number VARCHAR(15)'))

        if 'token_amount' not in booking_columns:
            db.session.execute(text('ALTER TABLE booking ADD COLUMN token_amount INTEGER DEFAULT 20'))
        if 'booking_type' not in booking_columns:
            db.session.execute(text('ALTER TABLE booking ADD COLUMN booking_type VARCHAR(50) DEFAULT "Test Drive"'))
        if 'receipt' not in booking_columns:
            db.session.execute(text('ALTER TABLE booking ADD COLUMN receipt TEXT DEFAULT "{}"'))

        db.session.commit()
    except Exception:
        db.session.rollback()


# ----------------- AUTH ROUTES -----------------

@app.route('/api/register', methods=['POST'])
def register():

    data = request.json

    name = data.get('name')
    email = data.get('email')
    password = data.get('password')
    phone_number = data.get('phone')

    if not name or not email or not password or not phone_number:

        return jsonify({
            "message": "All fields are required!"
        }), 400

    if len(phone_number) < 10:
        return jsonify({
            "message": "Please provide a valid phone number."
        }), 400

    user_exists = User.query.filter_by(
        email=email
    ).first()

    if user_exists:

        return jsonify({
            "message": "Email already registered!"
        }), 400

    hashed_password = generate_password_hash(
        password,
        method='pbkdf2:sha256'
    )

    new_user = User(
        name=name,
        email=email,
        password=hashed_password,
        phone_number=phone_number
    )

    try:

        db.session.add(new_user)
        db.session.commit()

        return jsonify({
            "message": "Registration successful!",
            "user": {
                "name": name,
                "email": email,
                "phone": phone_number
            }
        }), 201

    except Exception as e:

        db.session.rollback()

        return jsonify({
            "message": "Database Error during registration"
        }), 500


@app.route('/api/login', methods=['POST'])
def login():

    data = request.json

    email = data.get('email')
    password = data.get('password')
    phone_number = data.get('phone')

    if not email or not password or not phone_number:
        return jsonify({
            "message": "Email, password and phone number are required."
        }), 400

    user = User.query.filter_by(
        email=email
    ).first()

    if user and check_password_hash(
        user.password,
        password
    ) and user.phone_number == phone_number:

        return jsonify({
            "message": "Login successful!",
            "user": {
                "name": user.name,
                "email": user.email,
                "phone": user.phone_number
            }
        }), 200

    return jsonify({
        "message": "Invalid credentials or phone number mismatch!"
    }), 401


@app.route('/api/pay', methods=['POST'])
def pay():

    ensure_schema()

    data = request.json
    email = data.get('email')
    phone_number = data.get('phone')
    product_id = data.get('productId')
    payment_method = data.get('paymentMethod', 'UPI')
    payment_type = data.get('paymentType', 'token')

    if not email or not phone_number or not product_id:
        return jsonify({
            "message": "Email, phone and product are required for payment."
        }), 400

    if payment_method != 'UPI':
        return jsonify({
            "message": "Only UPI payment is supported right now. Please choose UPI to continue."
        }), 400

    user = User.query.filter_by(email=email).first()
    product = Product.query.filter_by(id=product_id).first()

    if not user or user.phone_number != phone_number:
        return jsonify({
            "message": "User not found or phone number mismatch."
        }), 401

    if not product:
        return jsonify({
            "message": "Selected car not found."
        }), 404

    if payment_type == 'token':
        amount = 20
        purpose = 'Test+Drive+Token'
    else:
        amount = product.price
        purpose = 'Car+Purchase+Payment'

    transaction_id = f"TV{random.randint(100000, 999999)}"
    receipt_date = datetime.utcnow().strftime('%d %B %Y')
    receipt_time = datetime.utcnow().strftime('%I:%M %p')
    upi_uri = f"upi://pay?pa={UPI_PAYEE_ID}&pn={UPI_PAYEE_NAME.replace(' ', '+')}&am={amount}&cu=INR&tn={purpose}&tr={transaction_id}"
    qr_url = f"https://api.qrserver.com/v1/create-qr-code/?size=280x280&data={quote_plus(upi_uri)}"

    return jsonify({
        "success": True,
        "message": "📱 Scan QR code with your UPI app and complete the payment.",
        "transactionId": transaction_id,
        "paymentMethod": payment_method,
        "paymentType": payment_type,
        "amount": amount,
        "tokenAmount": 20,
        "currency": "INR",
        "upiUri": upi_uri,
        "qrUrl": qr_url,
        "payeeId": UPI_PAYEE_ID,
        "payeeName": UPI_PAYEE_NAME,
        "purpose": purpose
    }), 200


@app.route('/api/book', methods=['POST'])
def book():

    ensure_schema()

    data = request.json
    email = data.get('email')
    phone_number = data.get('phone')
    product_id = data.get('productId')
    payment_method = data.get('paymentMethod', 'UPI')
    payment_type = data.get('paymentType', 'token')
    transaction_id = data.get('transactionId')

    if not email or not phone_number or not product_id or not transaction_id:
        return jsonify({
            "message": "Payment details and car selection are required to book."
        }), 400

    user = User.query.filter_by(email=email).first()
    product = Product.query.filter_by(id=product_id).first()

    if not user or user.phone_number != phone_number:
        return jsonify({
            "message": "Invalid user or phone number mismatch."
        }), 401

    if payment_method != 'UPI':
        return jsonify({
            "message": "Only UPI booking is supported right now. Please select UPI and try again."
        }), 400

    if not product:
        return jsonify({
            "message": "Car not found."
        }), 404

    token_amount = 20
    if payment_type == 'token':
        amount = token_amount
        booking_type = 'Test Drive'
        delivery_estimate = 'Within 1 day for test drive'
    else:
        amount = product.price
        booking_type = 'Purchase'
        delivery_estimate = 'Delivery estimate 5-7 business days'

    upi_uri = f"upi://pay?pa={UPI_PAYEE_ID}&pn={UPI_PAYEE_NAME.replace(' ', '+')}&am={amount}&cu=INR&tn={booking_type.replace(' ', '+')}&tr={transaction_id}"
    qr_url = f"https://api.qrserver.com/v1/create-qr-code/?size=280x280&data={quote_plus(upi_uri)}"

    receipt = {
        "receiptNumber": transaction_id,
        "date": datetime.utcnow().strftime('%d %B %Y'),
        "time": datetime.utcnow().strftime('%I:%M %p'),
        "carName": product.name,
        "bookingType": booking_type,
        "amountPaid": amount,
        "tokenAmount": token_amount,
        "deliveryEstimate": delivery_estimate,
        "phone": phone_number,
        "upiUri": upi_uri,
        "qrUrl": qr_url,
        "note": "A copy of this receipt is now available in your bookings."
    }

    new_booking = Booking(
        user_id=user.id,
        product_id=product.id,
        phone_number=phone_number,
        payment_method=payment_method,
        transaction_id=transaction_id,
        amount=amount,
        token_amount=token_amount,
        booking_type=booking_type,
        status='Confirmed',
        receipt=json.dumps(receipt)
    )

    try:
        db.session.add(new_booking)
        db.session.commit()

        return jsonify({
            "message": f"✅ {booking_type} confirmed for {product.name}! Your receipt has been saved.",
            "success": True,
            "booking": {
                "id": new_booking.id,
                "carName": product.name,
                "date": new_booking.booking_date.strftime('%d %B %Y'),
                "time": new_booking.booking_date.strftime('%I:%M %p'),
                "status": new_booking.status,
                "location": "Virtual VR Hub / Showroom",
                "paymentMethod": payment_method,
                "paymentType": payment_type,
                "bookingType": booking_type,
                "transactionId": transaction_id,
                "amount": amount,
                "tokenAmount": token_amount,
                "deliveryEstimate": delivery_estimate,
                "phone": phone_number,
                "receipt": receipt
            }
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({
            "message": "❌ Unable to save booking. Please restart the backend and try again.",
            "error": str(e)
        }), 500


@app.route('/api/bookings', methods=['GET'])
def get_bookings():
    ensure_schema()

    email = request.args.get('email')
    phone_number = request.args.get('phone')

    if not email or not phone_number:
        return jsonify({
            "message": "Email and phone are required to fetch bookings."
        }), 400

    user = User.query.filter_by(email=email).first()

    if not user or user.phone_number != phone_number:
        return jsonify({
            "message": "Invalid user credentials."
        }), 401

    bookings = Booking.query.filter_by(user_id=user.id).all()
    response = []

    for b in bookings:
        product = Product.query.filter_by(id=b.product_id).first()
        stored_receipt = {}
        try:
            stored_receipt = json.loads(b.receipt) if b.receipt else {}
        except Exception:
            stored_receipt = {}

        receipt_payload = {
            "receiptNumber": stored_receipt.get('receiptNumber', b.transaction_id),
            "carName": stored_receipt.get('carName', product.name if product else 'Unknown Car'),
            "amountPaid": stored_receipt.get('amountPaid', b.amount),
            "tokenAmount": stored_receipt.get('tokenAmount', b.token_amount),
            "bookingType": stored_receipt.get('bookingType', b.booking_type),
            "deliveryEstimate": stored_receipt.get('deliveryEstimate', 'Within 1 day for test drive' if b.booking_type == 'Test Drive' else 'Delivery estimate 5-7 business days'),
            "upiUri": stored_receipt.get('upiUri'),
            "qrUrl": stored_receipt.get('qrUrl'),
            "note": stored_receipt.get('note', 'A copy of this receipt is stored here.')
        }

        response.append({
            "id": b.id,
            "carName": product.name if product else 'Unknown Car',
            "date": b.booking_date.strftime('%d %B %Y'),
            "time": b.booking_date.strftime('%I:%M %p'),
            "location": "Virtual VR Hub / Showroom",
            "status": b.status,
            "paymentMethod": b.payment_method,
            "paymentType": b.booking_type,
            "bookingType": b.booking_type,
            "transactionId": b.transaction_id,
            "amount": b.amount,
            "tokenAmount": b.token_amount,
            "phone": b.phone_number,
            "receipt": receipt_payload
        })

    return jsonify(response), 200


@app.route('/api/products', methods=['GET'])
def get_products():

    products = Product.query.all()

    output = []

    for p in products:

        output.append({
            "id": p.id,
            "name": p.name,
            "price": p.price,
            "category": p.category,
            "image": p.image,
            "description": p.description,
            "rating": p.rating
        })

    return jsonify(output)

# ----------------- DATABASE SEED FUNCTION -----------------

def init_database():

    db.create_all()

    try:
        existing_columns = {
            row[1] for row in db.session.execute(text('PRAGMA table_info(user)')).fetchall()
        }
        if 'phone_number' not in existing_columns:
            db.session.execute(text('ALTER TABLE user ADD COLUMN phone_number VARCHAR(15)'))

        existing_booking_columns = {
            row[1] for row in db.session.execute(text('PRAGMA table_info(booking)')).fetchall()
        }
        if 'token_amount' not in existing_booking_columns:
            db.session.execute(text('ALTER TABLE booking ADD COLUMN token_amount INTEGER DEFAULT 20'))
        if 'booking_type' not in existing_booking_columns:
            db.session.execute(text('ALTER TABLE booking ADD COLUMN booking_type VARCHAR(50) DEFAULT "Test Drive"'))
        if 'receipt' not in existing_booking_columns:
            db.session.execute(text('ALTER TABLE booking ADD COLUMN receipt TEXT DEFAULT "{}"'))
        db.session.commit()
    except Exception:
        db.session.rollback()

    default_products = [

        # --- SEDANS ---

        Product(
            name="Volkswagen Virtus GT Plus",
            price=1940000,
            category="Sedan",

            image="https://imgd.aeplcdn.com/1920x1080/n/cw/ec/144681/virtus-exterior-right-front-three-quarter-6.jpeg?isig=0&q=80&q=80",

            description=(
                "Fuel: Petrol | Mileage: 18.4 kmpl | "
                "Engine: 1498cc TSI Turbo | Transmission: DSG | "
                "Features: 8-inch Touchscreen, Cruise Control, Wireless Charging"
            ),

            rating=4.7
        ),

        Product(
            name="Hyundai Verna SX",
            price=1550000,
            category="Sedan",

            image="https://turbocharged.in/wp-content/uploads/2024/01/Hyundai-Verna-Garage-update.jpg",

            description=(
                "Fuel: Petrol | Mileage: 19.4 kmpl | "
                "Engine: 1591cc | Transmission: IVT | "
                "Features: BlueLink Connected, Wireless Charger, 7-inch Display"
            ),

            rating=4.6
        ),

        Product(
            name="Skoda Slavia Monte Carlo",
            price=1790000,
            category="Sedan",

            image="https://carzovo.com/wp-content/uploads/2025/08/skoda-limited-edition.webp",

            description=(
                "Fuel: Petrol | Mileage: 20.6 kmpl | "
                "Engine: 1498cc TSI Turbo | Transmission: 6-Speed MT | "
                "Features: All-Black Exterior, Sporty Alloys, ABS & ESC"
            ),

            rating=4.8
        ),

        Product(
            name="Skoda Superb 4x4",
            price=3050000,
            category="Sedan",

            image="https://images.squarespace-cdn.com/content/v1/56893da11c1210fead067d42/1753189149108-VAYNMP7RMOQDSLYOI5VK/IMGP7251+Large.jpeg",

            description=(
                "Fuel: Petrol | Mileage: 16.5 kmpl | "
                "Engine: 1984cc Turbo | Transmission: 7-Speed DSG All-Wheel Drive | "
                "Features: 4x4 Traction, Virtual Cockpit, Premium Leather Seats, Adaptive Cruise Control"
            ),

            rating=4.7
        ),

        # --- COMPACT SUVs ---

        Product(
            name="Tata Nexon Fearless+ S",
            price=1350000,
            category="Compact SUVs",

            image="https://imgd.aeplcdn.com/664x374/n/cw/ec/141867/nexon-facelift-exterior-right-front-three-quarter-69.jpeg?isig=0&q=80",

            description=(
                "Fuel: Turbo Petrol | Mileage: 17.5 kmpl | "
                "Engine: 1199cc | Transmission: DCA | "
                "Features: 7-inch Touchscreen, Rear Parking Camera, Connected Experience"
            ),

            rating=4.5
        ),

        Product(
            name="Hyundai Creta SX",
            price=1450000,
            category="Compact SUVs",

            image="https://stimg.cardekho.com/images/carexteriorimages/930x620/Hyundai/Creta/8667/1751535724464/exterior-image-166.jpg",

            description=(
                "Fuel: Petrol | Mileage: 16.8 kmpl | "
                "Engine: 1497cc Turbo | Transmission: Automatic | "
                "Features: BlueLink, 10.25-inch Display, Panoramic Sunroof Option"
            ),

            rating=4.6
        ),

        Product(
            name="Kia Sonet HTX",
            price=1320000,
            category="Compact SUVs",

            image="https://www.kia.com/content/dam/kia2/in/en/our-vehicles/showroom/sonet/slider/new/range-d.jpg",

            description=(
                "Fuel: Turbo Petrol | Mileage: 18.0 kmpl | "
                "Engine: 998cc | Transmission: DCT | "
                "Features: 8-inch Touchscreen, Bose Sound, Wireless Charging"
            ),

            rating=4.5
        ),

        # --- BIG SUVs ---

        Product(
            name="Toyota Fortuner Legender",
            price=4366000,
            category="Big SUVs",

            image="https://imgd.aeplcdn.com/1920x1080/n/cw/ec/137767/fortuner-legender-exterior-left-front-three-quarter-5.jpeg?isig=0&q=80&q=80",

            description=(
                "Fuel: Diesel | Mileage: 14.2 kmpl | "
                "Engine: 2755cc | Transmission: 4X4 AWD | "
                "Features: 8-inch Touchscreen, Panoramic Sunroof, 360 Camera, Off-Road Capability"
            ),

            rating=4.8
        ),

        Product(
            name="MG Gloster Savvy",
            price=3349000,
            category="Big SUVs",

            image="https://imgd.aeplcdn.com/1920x1080/n/cw/ec/129689/gloster-exterior-right-front-three-quarter-3.jpeg?isig=0&q=80&q=80",

            description=(
                "Fuel: Diesel | Mileage: 14.0 kmpl | "
                "Engine: 1996cc | Transmission: 8-Speed AT | "
                "Features: iSmart AI, 12.3-inch Display, Panoramic Sunroof, Premium Audio"
            ),

            rating=4.7
        ),

        Product(
            name="Hyundai Alcazar Signature",
            price=3050000,
            category="Big SUVs",

            image="https://imgd-ct.aeplcdn.com/664x415/n/cw/ec/157825/alcazar-facelift-exterior-left-front-three-quarter-3.jpeg?isig=0&q=80",

            description=(
                "Fuel: Petrol | Mileage: 16.0 kmpl | "
                "Engine: 1497cc Turbo | Transmission: 7-Speed DCT | "
                "Features: 7-Seater, 10.25-inch Display, Dual Panoramic Sunroof, BlueLink"
            ),

            rating=4.6
        ),

        # --- OFFROADING ---

        Product(
            name="Mahindra Thar Earth Edition",
            price=1680000,
            category="Offroading Cars",

            image="https://imgd.aeplcdn.com/1600x900//n/cw/ec/171695/mahindra-thar-right-front-three-quarter3.jpeg?isig=0&q=75",

            description=(
                "Fuel: Diesel | Mileage: 12.5 kmpl | "
                "Engine: 2184cc Turbo | Transmission: Manual 4X4 | "
                "Features: Removable Top, Off-Road Suspension, All-Terrain Tires, Adventure Ready"
            ),

            rating=4.6
        ),

        Product(
            name="Jeep Wrangler Sahara",
            price=11000000,
            category="Offrooding Cars",

            image="https://i.ytimg.com/vi/v8v5mT2-9Ec/hq720.jpg?sqp=-oaymwEhCK4FEIIDSFryq4qpAxMIARUAAAAAGAElAADIQj0AgKJD&rs=AOn4CLAHxWEM4-r1uP2dSZbuncNOQm5Mig",

            description=(
                "Fuel: Petrol | Mileage: 10.2 kmpl | "
                "Engine: 3600cc V6 | Transmission: 8-Speed Auto | "
                "Features: Removable Doors, Iconic Design, 4WD, Legendary Off-Road Performance"
            ),

            rating=4.8
        ),

        Product(
            name="Toyota Land Cruiser Prado",
            price=8700000,
            category="Offroading Cars",

            image="https://imgcdn.zigwheels.com.au/large/gallery/exterior/1/13/toyota-land-cruiser-prado-front-angle-low-view-440954.jpg",

            description=(
                "Fuel: Diesel | Mileage: 11.0 kmpl | "
                "Engine: 2755cc | Transmission: 6-Speed AT | "
                "Features: Multi-Terrain Select, Crawl Control, Luxury Comfort, Premium Interior"
            ),

            rating=4.7
        ),

        # --- EVs ---

        Product(
            name="Tata Curvv EV Empowered+",
            price=2199000,
            category="EVs",

            image="https://cdn-s3.autocarindia.com/Tata/harrier-ev/OP707085.jpg?w=728&q=75",

            description=(
                "Fuel: Electric | Range: 502 km | "
                "Battery: 55 kWh | Fast Charging 10-80% in 30 min | "
                "Features: 10.25-inch Display, iRA Connected, 50+ EV Features"
            ),

            rating=4.6
        ),

        Product(
            name="MG ZS EV Excite",
            price=2180000,
            category="EVs",

            image="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTMLVvb6jgsJuAKvnhj64-jM9waIXaKqBLfRw&s",

            description=(
                "Fuel: Electric | Range: 461 km | "
                "Battery: 50.3 kWh | Fast Charging | "
                "Features: iSmart AI, 10.1-inch Touchscreen, Connected Experience, Eco-Friendly"
            ),

            rating=4.5
        ),

        Product(
            name="Hyundai Kona Electric",
            price=2490000,
            category="EVs",

            image="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQNsAdM0jJjGHop9pNREg3YfiGWhlLcW4nUFg&s",

            description=(
                "Fuel: Electric | Range: 452 km | "
                "Battery: 39.2 kWh | Fast Charging 10-80% in 42 min | "
                "Features: BlueLink, 10.25-inch Display, Autonomous Level 2, Luxury EV"
            ),

            rating=4.6
        ),

        Product(
            name="Mahindra BE 6",
            price=2290000,
            category="EVs",

            image="https://img.republicworld.com/all_images/mahindra-be-6-formula-e-edition-launched-in-india-check-out-photos-1764178789415-16_9.webp?w=1200&h=675&q=75&format=webp",

            description=(
                "Fuel: Electric | Range: 480 km | "
                "Battery: 60 kWh | Fast Charging 10-80% in under 35 min | "
                "Features: Connected Cockpit, Smart EV Tech, Spacious Cabin, Modern Design"
            ),

            rating=4.6
        ),

        # --- SPORTS CARS ---

        Product(
            name="Ford Mustang GT Fastback",
            price=9500000,
            category="Sports Cars",

            image="https://iris.carsalesportal.co.za/cdn/lazarus-motor-group/posts/202411/New-Ford-Mustang-GT-Redefines-Driving-Freedom-with-Immersive-Digital-Cockpit-Advanced-5-0L-V8-Engine-and-Bold-Style-1.jpg",

            description=(
                "Fuel: Petrol | 0-100 in 4.3s | "
                "Engine: 4999cc V8 | 10-Speed Auto | "
                "Features: Iconic Design, Performance Exhaust, Premium Comfort, American Legend"
            ),

            rating=4.9
        ),

        Product(
            name="Chevrolet Camaro SS",
            price=7800000,
            category="Sports Cars",

            image="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQma65H5h6RTtE7VBXSQrHSMU_m2i93QBcj-Q&s",

            description=(
                "Fuel: Petrol | 0-100 in 4.0s | "
                "Engine: 6498cc V8 | 6-Speed MT | "
                "Features: Aggressive Styling, Track-Ready, Premium Stereo, Muscle Car Icon"
            ),

            rating=4.7
        ),

        Product(
            name="Porsche 911 Carrera",
            price=27500000,
            category="Sports Cars",

            image="https://media.ed.edmunds-media.com/porsche/911/2026/oem/2026_porsche_911_coupe_carrera-4-gts_fq_oem_1_1280.jpg",

            description=(
                "Fuel: Petrol | 0-100 in 3.7s | "
                "Engine: 2981cc Twin-Turbo | 8-Speed PDK | "
                "Features: Iconic 911 DNA, Precision Engineering, Luxury Performance, Legendary"
            ),

            rating=4.9
        ),

        # --- LUXURY CARS ---

        Product(
            name="BMW M3 Competition",
            price=14100000,
            category="Luxury Cars",

            image="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSzIi4KA2_Dl7FhrF0S4n-aELjbRpyxaYiZBw&s",

            description=(
                "Fuel: Petrol | Engine: 2993cc Twin-Turbo | "
                "Power: 503 bhp | AWD | "
                "Features: M Sport Package, Premium Audio, Adaptive Suspension, Ultimate Performance"
            ),

            rating=4.9
        ),

        Product(
            name="Mercedes-Benz S-Class Exclusive",
            price=21000000,
            category="Luxury Cars",

            image="https://imgd-ct.aeplcdn.com/664x415/n/cw/ec/48067/s-class-exterior-left-front-three-quarter-2.jpeg?isig=0&q=80",

            description=(
                "Fuel: Petrol | Engine: 2999cc Twin-Turbo | "
                "Comfort: Executive Rear Seating | Luxury Tech | "
                "Features: E-Active Body Control, Panoramic Roof, Premium Sound, Iconic Luxury"
            ),

            rating=4.9
        ),

        Product(
            name="Audi A8 L Premium",
            price=19500000,
            category="Luxury Cars",

            image="https://imgd.aeplcdn.com/1920x1080/n/cw/ec/124141/a8-l-exterior-left-front-three-quarter-21.jpeg?isig=0&q=80&q=80",

            description=(
                "Fuel: Petrol | Engine: 2995cc Turbo | "
                "Features: Adaptive Cruise | Matrix LED | "
                "Technology: AI Assistant, Panoramic Sunroof, Premium Nappa Leather, Pinnacle Luxury"
            ),

            rating=4.8
        ),

        # --- EXTRA CARS TO FILL EACH CATEGORY (MIN 5 CARS) ---

        Product(
            name="Honda City ZX",
            price=1650000,
            category="Sedan",
            image="https://blogs.gomechanic.com/wp-content/uploads/2020/04/xnew-honda-city-rs-image-1-1574676994-1574686932.jpg",
            description="Fuel: Petrol | Mileage: 17.8 kmpl | Engine: 1498cc | Features: Touchscreen, Rear Camera, Comfort Seats",
            rating=4.5
        ),

        Product(
            name="Maruti Ciaz Alpha",
            price=1490000,
            category="Sedan",
            image="https://imgd.aeplcdn.com/370x208/n/cw/ec/43630/maruti-suzuki-ciaz-right-front-three-quarter-10.jpeg?wm=1&q=80",
            description="Fuel: Petrol | Mileage: 20.0 kmpl | Engine: 1462cc | Features: Smart Play Studio, Cruise Control, LED Lighting",
            rating=4.4
        ),

        Product(
            name="Maruti Brezza ZXI+",
            price=1380000,
            category="Compact SUVs",
            image="https://imgd.aeplcdn.com/664x374/n/cw/ec/107543/brezza-exterior-right-front-three-quarter-6.jpeg?isig=0&q=80",
            description="Fuel: Petrol | Mileage: 17.3 kmpl | Engine: 1462cc | Features: Sunroof, 360 Camera, Connected Car Tech",
            rating=4.5
        ),

        Product(
            name="Mahindra XUV 3XO AX7",
            price=1590000,
            category="Compact SUVs",
            image="https://img.gaadicdn.com/images/carexteriorimages/930x620/Mahindra/XUV-3XO/10184/1751086388636/exterior-image-164.jpg",
            description="Fuel: Petrol | Mileage: 18.0 kmpl | Engine: 1997cc | Features: ADAS, 10.25-inch Screen, Premium Cabin",
            rating=4.6
        ),

        Product(
            name="Mahindra XUV700 AX7",
            price=2490000,
            category="Big SUVs",
            image="https://images.firstpost.com/wp-content/uploads/2021/09/mahindra-xuv700-ax7-priced-from-rs-17-59-lakh-all-variant-prices-revealed-deliveries-start-7-october.jpg",
            description="Fuel: Diesel | Mileage: 16.0 kmpl | Engine: 2198cc | Features: 7-Seater, ADAS, Premium Audio",
            rating=4.7
        ),

        Product(
            name="Tata Safari Accomplished",
            price=2690000,
            category="Big SUVs",
            image="https://imgd.aeplcdn.com/664x374/n/cw/ec/138895/safari-facelift-exterior-right-front-three-quarter-38.jpeg?isig=0&q=80",
            description="Fuel: Diesel | Mileage: 14.8 kmpl | Engine: 1956cc | Features: Panoramic Sunroof, 360 Camera, Premium Seats",
            rating=4.6
        ),

        Product(
            name="Force Gurkha 5 Door",
            price=1880000,
            category="Offroading Cars",
            image="https://imgd.aeplcdn.com/664x374/n/cw/ec/124851/five-door-gurkha-exterior-right-front-three-quarter-3.jpeg?isig=0&q=80",
            description="Fuel: Diesel | Mileage: 14.5 kmpl | Engine: 2596cc | Features: 4x4, Ladder Frame, Rugged Off-Road Build",
            rating=4.5
        ),

        Product(
            name="Isuzu D-Max V-Cross",
            price=3100000,
            category="Offroading Cars",
            image="https://cf-images.assettype.com/thequint%2F2016-12%2F0fe3596b-9107-4f45-b7b0-19b8b09dda3c%2F13326c3c-3c80-469b-9bf4-4d702926bd44.jpg?auto=format%2Ccompress&fmt=webp&width=720",
            description="Fuel: Diesel | Mileage: 13.8 kmpl | Engine: 1898cc | Features: 4x4, Tough Body, Adventure-ready Cabin",
            rating=4.6
        ),

        Product(
            name="BYD Atto 3",
            price=2490000,
            category="EVs",
            image="https://imgd.aeplcdn.com/664x374/n/cw/ec/130183/atto-3-exterior-right-front-three-quarter-94.jpeg?isig=0&q=80",
            description="Fuel: Electric | Range: 521 km | Battery: 60.48 kWh | Features: 12.8-inch Rotating Screen, Fast Charging",
            rating=4.7
        ),

        Product(
            name="Mahindra Scorpio-N Signature",
            price=2690000,
            category="Big SUVs",
            image="https://cdn-s3.autocarindia.com/legacy/cdni/ExtraImages/20231016030636_Websiteimagesasdfasdfasdfasd.jpg?w=728&q=75",
            description="Fuel: Diesel | Range: 682 km | Battery: 79 kWh | Features: Connected AI, Premium Cabin, Fast Charging",
            rating=4.8
        ),

        Product(
            name="Nissan GT-R",
            price=22000000,
            category="Sports Cars",
            image="https://cdn.dealeraccelerate.com/bagauction/15/2707/118616/1920x1440/2021-nissan-gt-r-nismo",
            description="Fuel: Petrol | 0-100 in 2.8s | Engine: 3799cc V6 | Features: AWD, Track Performance, Premium Interior",
            rating=4.9
        ),

        Product(
            name="Lamborghini Huracan EVO",
            price=43000000,
            category="Sports Cars",
            image="https://i.pinimg.com/736x/cb/6e/fc/cb6efca624cfb9811f71be5dfd33dc5d.jpg",
            description="Fuel: Petrol | 0-100 in 2.9s | Engine: 5204cc V10 | Features: AWD, Carbon Styling, Luxury Cabin",
            rating=5.0
        ),

        Product(
            name="Rolls-Royce Ghost",
            price=72000000,
            category="Luxury Cars",
            image="https://cdn.prod.website-files.com/661d6e0d2e84ef511db18f17/6818c476064f22578f7f3f6a_Rolls-Royce%2520Ghost%2520II-Gallery-001.webp",
            description="Fuel: Petrol | Engine: 6750cc V12 | Features: Executive Rear Seating, Bespoke Cabin, Signature Luxury",
            rating=5.0
        ),

        Product(
            name="Range Rover Autobiography",
            price=28000000,
            category="Luxury Cars",
            image="https://imgd.aeplcdn.com/664x374/n/cw/ec/107719/new-range-rover-exterior-left-front-three-quarter.jpeg?isig=0&q=80",
            description="Fuel: Diesel | Engine: 2997cc | Features: Air Suspension, Premium Interior, Advanced Driver Assistance",
            rating=4.9
        ),

        Product(
            name="Mitsubishi Outlander PHEV",
            price=3400000,
            category="Offroading Cars",
            image="https://cdn.motor1.com/images/mgl/Oo11eY/s3/2023-mitsubishi-outlander-phev.jpg",
            description="Fuel: Plug-in Hybrid | EV Range: 67 km | Engine: 2.4L Petrol + Motor | Transmission: CVT | Features: AWD, 7-Seater, Driver Assist, Connected Cabin",
            rating=4.5
        ),

        Product(
            name="Jeep Grand Cherokee Trailhawk",
            price=8700000,
            category="Offroading Cars",
            image="https://www.topgear.com/sites/default/files/images/cars-road-test/carousel/2016/12/145b3b6c91f9258a90fd0b61d15512d2/2017-jeep-grand-cherokee-trailhawk-front-three-quarter-04-e1458585838780.jpg",
            description="Fuel: Petrol | Mileage: 12.0 kmpl | Engine: 3600cc V6 | Transmission: 8-Speed Auto | Features: 4x4 Terrain Capability, Selec-Terrain, Premium Off-Road Comfort",
            rating=4.6
        ),

        Product(
            name="Subaru Outback",
            price=4100000,
            category="Offroading Cars",
            image="https://di-uploads-pod2.dealerinspire.com/centennialsubaru/uploads/2024/02/2024_Subaru_Outback_Family.png",
            description="Fuel: Petrol | Mileage: 14.5 kmpl | Engine: 2498cc Boxer | Transmission: CVT AWD | Features: X-Mode, EyeSight Safety, Roof Rails, Spacious Interior",
            rating=4.4
        ),

        Product(
            name="Land Rover Defender 90",
            price=9200000,
            category="Offroading Cars",
            image="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSxEwWmQ43EUNBVOr9zjUr_0v5OTt5d3j_wjw&s",
            description="Fuel: Petrol | Mileage: 12.0 kmpl | Engine: 2997cc Turbo | Transmission: 8-Speed Auto | Features: 4x4 Terrain Response, Compact 3-Door Design, Luxury Off-Road Capability",
            rating=4.7
        ),

        Product(
            name="Jeep Compass Trailhawk",
            price=2600000,
            category="Offrooding Cars",
            image="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSL2Z0hg4RCEnpXhbUW_sC7vP7BTl2UVSr3Sg&s",
            description="Fuel: Petrol | Mileage: 13.5 kmpl | Engine: 1956cc | Features: 4x4, Adventure Styling, Off-Road Capability",
            rating=4.5
        ),

        Product(
            name="Land Rover Defender 130",
            price=9500000,
            category="Offrooding Cars",
            image="https://i.cdn.newsbytesapp.com/images/l74920220519091933.jpeg",
            description="Fuel: Diesel | Mileage: 12.0 kmpl | Engine: 2996cc V8 | Features: Premium 4x4, Luxury Cabin, Rugged Design",
            rating=4.8
        ),

        Product(
            name="Mercedes-Benz G-Class AMG",
            price=18000000,
            category="Offrooding Cars",
            image="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ_pEyW-eU5nKz2VpJgYPIuTrcLizEmVqzbPg&s",
            description="Fuel: Petrol | Mileage: 10.0 kmpl | Engine: 3982cc | Features: Iconic G-Wagen, AWD, Luxury Off-Road",
            rating=4.9
        ),

        Product(
            name="Ford Bronco Badlands",
            price=6900000,
            category="Offrooding Cars",
            image="https://di-uploads-pod39.dealerinspire.com/tuttleclickford/uploads/2022/06/Bronco_Eruption-Green_01.jpg",
            description="Fuel: Petrol | Mileage: 11.8 kmpl | Engine: 2694cc | Features: Removable Roof, 4x4, Trail-ready Build",
            rating=4.7
        ),

        Product(
            name="Suzuki Jimny Alpha",
            price=1250000,
            category="Offroading Cars",
            image="https://stimg.cardekho.com/images/carexteriorimages/630x420/Maruti/Jimny/6182/1686117643111/exterior-image-168.jpg?tr=w-360",
            description="Fuel: Petrol | Mileage: 16.0 kmpl | Engine: 1462cc | Features: Compact 4x4, Easy Maneuverability, Adventure Styling",
            rating=4.6
        )

    ]

    existing_products = {product.name: product for product in Product.query.all()}

    updated = 0
    added = 0

    for product in default_products:
        existing = existing_products.get(product.name)
        if existing is None:
            db.session.add(product)
            added += 1
            continue

        existing.price = product.price
        existing.category = product.category
        existing.image = product.image
        existing.description = product.description
        existing.rating = product.rating
        updated += 1

    db.session.commit()

    if updated == 0 and added == 0:
        print("✅ Default catalog is already up to date.")
    else:
        print(f"🔄 Seed refresh complete: {updated} updated, {added} added.")

# ----------------- MAIN SERVER -----------------

if __name__ == '__main__':

    with app.app_context():

        init_database()

    print(
        "🚀 Flask Server Starting on http://127.0.0.1:5000"
    )

    app.run(
        debug=True,
        port=5000
    )