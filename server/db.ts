import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Booking,
  PaymentRecord,
  RepairService,
  TechnicianPlan,
  UserPublic,
  UserRole,
} from '../src/shared/types';
import { hashPassword } from './auth';

export interface StoredUser extends UserPublic {
  passwordHash: string;
}

export interface CheckoutSessionRecord {
  sessionId: string;
  mode: 'repair' | 'pro_subscription';
  bookingId?: string;
  serviceTitle: string;
  customerEmail: string;
  customerName: string;
  technicianEmail: string;
  technicianName: string;
  amount: number;
  currency: string;
  status: 'open' | 'paid' | 'cancelled';
  transactionId?: string;
  createdAt: string;
  paidAt?: string;
}

export interface FixMateDatabase {
  users: StoredUser[];
  services: RepairService[];
  bookings: Booking[];
  payments: PaymentRecord[];
  checkoutSessions: CheckoutSessionRecord[];
  nextTicketNumber: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'fixmate-db.json');

let dbCache: FixMateDatabase | null = null;

function createSeedDatabase(): FixMateDatabase {
  // For seeded accounts, use env override if set; otherwise create non-guessable per-install hashes
  // while demo preview buttons authenticate seeded accounts via the server's demo endpoint.
  const adminPwd = process.env.ADMIN_PASSWORD?.trim() || crypto.randomBytes(24).toString('hex');
  const demoRandomPwd = () => crypto.randomBytes(24).toString('hex');

  const users: StoredUser[] = [
    {
      _id: 'usr-admin-1',
      name: 'Arif Hossain',
      email: 'admin@fixmate.com',
      image: '',
      role: 'admin',
      phone: '01711-000100',
      area: 'Gulshan, Dhaka',
      bio: 'Platform operations lead overseeing technician verification, quality control, and dispute resolution.',
      plan: 'pro',
      passwordHash: hashPassword(adminPwd),
      createdAt: '2026-08-01T09:00:00.000Z',
    },
    {
      _id: 'usr-tech-1',
      name: 'Rahim Uddin',
      email: 'rahim.tech@fixmate.com',
      image: '',
      role: 'technician',
      phone: '01722-334455',
      area: 'Dhanmondi, Dhaka',
      bio: '8+ years repairing smartphones, laptops, LED TVs, and residential wiring. Micro-soldering certified with 90-day workmanship warranty.',
      plan: 'pro',
      passwordHash: hashPassword(demoRandomPwd()),
      createdAt: '2026-08-15T10:30:00.000Z',
    },
    {
      _id: 'usr-tech-2',
      name: 'Nusrat Jahan',
      email: 'nusrat.tech@fixmate.com',
      image: '',
      role: 'technician',
      phone: '01819-445566',
      area: 'Dhanmondi, Gulshan, Banani',
      bio: 'Certified HVAC and home appliance specialist covering inverter AC servicing, refrigerators, front-load washers, and electrical safety.',
      plan: 'pro',
      passwordHash: hashPassword(demoRandomPwd()),
      createdAt: '2026-08-20T11:15:00.000Z',
    },
    {
      _id: 'usr-cust-1',
      name: 'Farhan Ahmed',
      email: 'customer@fixmate.com',
      image: '',
      role: 'customer',
      phone: '01611-223344',
      area: 'Uttara, Dhaka',
      bio: 'Homeowner in Uttara Sector 4.',
      plan: 'free',
      passwordHash: hashPassword(demoRandomPwd()),
      createdAt: '2026-09-05T14:00:00.000Z',
    },
    {
      _id: 'usr-cust-2',
      name: 'Sadia Rahman',
      email: 'sadia@fixmate.com',
      image: '',
      role: 'customer',
      phone: '01733-556677',
      area: 'Banani, Dhaka',
      bio: 'Product designer based in Banani.',
      plan: 'free',
      passwordHash: hashPassword(demoRandomPwd()),
      createdAt: '2026-09-12T16:20:00.000Z',
    },
    {
      _id: 'usr-cust-3',
      name: 'Tanvir Hasan',
      email: 'tanvir@fixmate.com',
      image: '',
      role: 'customer',
      phone: '01555-121212',
      area: 'Mohammadpur, Dhaka',
      bio: 'Software engineer in Mohammadpur.',
      plan: 'free',
      passwordHash: hashPassword(demoRandomPwd()),
      createdAt: '2026-09-18T08:45:00.000Z',
    },
  ];

  const services: RepairService[] = [
    {
      _id: 'svc-1',
      title: 'Refrigerator Gas Recharge',
      category: 'Refrigerator',
      description:
        'Full compressor pressure test, leak detection, vacuum evacuation, and R600a/R134a refrigerant refill with thermostat calibration.',
      image: '',
      basePrice: 35,
      estimatedDuration: '2 hours',
      serviceMode: 'Home Visit',
      serviceArea: 'Dhanmondi, Gulshan, Banani',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-16T10:00:00.000Z',
    },
    {
      _id: 'svc-2',
      title: 'Ceiling Fan & Switchboard Fix',
      category: 'Electrical',
      description:
        'Capacitor replacement, regulator upgrade, loose socket rewiring, and MCB load inspection for safe bedroom and living room circuits.',
      image: '',
      basePrice: 15,
      estimatedDuration: '1 hour',
      serviceMode: 'Home Visit',
      serviceArea: 'Dhanmondi, Lalmatia',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-15T12:00:00.000Z',
    },
    {
      _id: 'svc-3',
      title: 'TV Wall Mount & Setup',
      category: 'TV',
      description:
        'Laser-leveled heavy-duty bracket mounting for 32" to 75" LED/OLED TVs, concealed cable routing, and soundbar alignment.',
      image: '',
      basePrice: 20,
      estimatedDuration: '1-2 hours',
      serviceMode: 'Home Visit',
      serviceArea: 'Uttara, Banani, Gulshan',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-14T09:30:00.000Z',
    },
    {
      _id: 'svc-4',
      title: 'LED TV Backlight Repair',
      category: 'TV',
      description:
        'Diagnosis and replacement of burned-out LED backlight strips and T-Con board power rails for dim or black-screen TVs with sound.',
      image: '',
      basePrice: 70,
      estimatedDuration: '1 day',
      serviceMode: 'Shop Drop-off',
      serviceArea: 'Dhanmondi, Dhaka',
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-13T15:00:00.000Z',
    },
    {
      _id: 'svc-5',
      title: 'Washing Machine Drum & Motor Repair',
      category: 'Washing Machine',
      description:
        'Bearing and shock absorber replacement, drain pump clearing, belt tensioning, and spin-cycle balance testing for top & front loaders.',
      image: '',
      basePrice: 50,
      estimatedDuration: '2-3 hours',
      serviceMode: 'Home Visit',
      serviceArea: 'Dhanmondi, Mirpur, Uttara',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-12T11:20:00.000Z',
    },
    {
      _id: 'svc-6',
      title: 'House Wiring Fault Finding',
      category: 'Electrical',
      description:
        'Thermal inspection and insulation testing to trace short circuits, tripping breakers, earth leakage, and IPS transfer switch faults.',
      image: '',
      basePrice: 30,
      estimatedDuration: '2 hours',
      serviceMode: 'Home Visit',
      serviceArea: 'Dhanmondi, Mohammadpur',
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-11T16:40:00.000Z',
    },
    {
      _id: 'svc-7',
      title: 'AC Servicing & Gas Refill',
      category: 'AC',
      description:
        'Deep foam jet wash of indoor & outdoor units, drain pipe flush, pressure leak check and R32/R410A top-up for crisp cooling.',
      image: '',
      basePrice: 40,
      estimatedDuration: '2 hours',
      serviceMode: 'Home Visit',
      serviceArea: 'Dhanmondi, Dhaka',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-10T08:00:00.000Z',
    },
    {
      _id: 'svc-8',
      title: 'Laptop Deep Cleaning & Thermal Paste',
      category: 'Laptop & PC',
      description:
        'Complete fan dust removal, heatsink cleaning, Arctic MX-6 thermal paste reapplication, and stress-test temperature verification.',
      image: '',
      basePrice: 35,
      estimatedDuration: '2-3 hours',
      serviceMode: 'Shop Drop-off',
      serviceArea: 'Dhanmondi, Dhaka',
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-09T14:15:00.000Z',
    },
    {
      _id: 'svc-9',
      title: 'Smartphone Screen Replacement',
      category: 'Smartphone',
      description:
        'OEM-grade OLED/LCD glass & digitizer replacement for iPhone, Samsung Galaxy, and Pixel devices with waterproof seal restoration.',
      image: '',
      basePrice: 55,
      estimatedDuration: '45-60 mins',
      serviceMode: 'Shop Drop-off',
      serviceArea: 'Dhanmondi, Dhaka',
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-08T11:00:00.000Z',
    },
    {
      _id: 'svc-10',
      title: 'Split AC Installation & Uninstallation',
      category: 'AC',
      description:
        'Complete indoor/outdoor mounting, copper pipe flaring, vacuum purging and test cooling run for 1 to 2.5 ton split units.',
      image: '',
      basePrice: 75,
      estimatedDuration: '3 hours',
      serviceMode: 'Home Visit',
      serviceArea: 'Dhanmondi, Gulshan, Banani',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-07T09:10:00.000Z',
    },
    {
      _id: 'svc-11',
      title: 'Phone Battery Replacement',
      category: 'Smartphone',
      description:
        'Zero-cycle certified lithium-ion battery swap with charging IC check and battery health calibration while you wait.',
      image: '',
      basePrice: 25,
      estimatedDuration: '45 mins',
      serviceMode: 'Shop Drop-off',
      serviceArea: 'Dhanmondi, Banani',
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-06T13:00:00.000Z',
    },
    {
      _id: 'svc-12',
      title: 'Laptop Motherboard Diagnosis & Repair',
      category: 'Laptop & PC',
      description:
        'Board-level power rail diagnostics, MOSFET/charging IC micro-soldering, BIOS recovery, and liquid-damage ultrasonic cleaning.',
      image: '',
      basePrice: 80,
      estimatedDuration: '1-2 days',
      serviceMode: 'Shop Drop-off',
      serviceArea: 'Dhanmondi, Dhaka',
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-05T10:45:00.000Z',
    },
    {
      _id: 'svc-13',
      title: 'Front-Load Washing Machine Descaling',
      category: 'Washing Machine',
      description:
        'Heater coil descaling, rubber door gasket deep sanitization, detergent drawer flush, and inlet valve filter maintenance.',
      image: '',
      basePrice: 38,
      estimatedDuration: '90 mins',
      serviceMode: 'Home Visit',
      serviceArea: 'Gulshan, Banani, Uttara',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-04T15:30:00.000Z',
    },
    {
      _id: 'svc-14',
      title: 'Inverter AC PCB Repair',
      category: 'AC',
      description:
        'Component-level troubleshooting and repair of indoor & outdoor inverter AC control boards, IPM modules, and sensor relays.',
      image: '',
      basePrice: 90,
      estimatedDuration: '1-2 days',
      serviceMode: 'Shop Drop-off',
      serviceArea: 'Dhanmondi, Gulshan',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      approvalStatus: 'pending',
      isAvailable: true,
      createdAt: '2026-11-18T10:15:00.000Z',
    },
    {
      _id: 'svc-15',
      title: 'Gaming PC Health Check',
      category: 'Laptop & PC',
      description:
        'Full GPU/CPU thermal benchmark, PSU rail stability check, AIO cooler inspection, cable tidy-up, and driver/BIOS tune-up.',
      image: '',
      basePrice: 30,
      estimatedDuration: '2 hours',
      serviceMode: 'Shop Drop-off',
      serviceArea: 'Dhanmondi, Dhaka',
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      approvalStatus: 'pending',
      isAvailable: true,
      createdAt: '2026-11-17T16:00:00.000Z',
    },
  ];

  const bookings: Booking[] = [
    {
      _id: 'bkg-1048',
      ticketCode: '#FM-1048',
      serviceId: 'svc-7',
      serviceTitle: 'AC Servicing & Gas Refill',
      serviceImage: '',
      category: 'AC',
      basePrice: 40,
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      customerName: 'Farhan Ahmed',
      customerEmail: 'customer@fixmate.com',
      customerPhone: '01611-223344',
      address: 'House 12, Road 7, Sector 4, Uttara, Dhaka',
      preferredDate: '2026-12-26',
      problemDescription: 'Bedroom AC drips water inside and cooling is weak. 1.5 ton Gree split.',
      status: 'requested',
      finalAmount: 40,
      paymentStatus: 'unpaid',
      statusHistory: [{ status: 'requested', changedAt: '2026-12-18T09:00:00.000Z' }],
      createdAt: '2026-12-18T09:00:00.000Z',
    },
    {
      _id: 'bkg-1047',
      ticketCode: '#FM-1047',
      serviceId: 'svc-3',
      serviceTitle: 'TV Wall Mount & Setup',
      serviceImage: '',
      category: 'TV',
      basePrice: 20,
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      customerName: 'Farhan Ahmed',
      customerEmail: 'customer@fixmate.com',
      customerPhone: '01611-223344',
      address: 'House 12, Road 7, Sector 4, Uttara, Dhaka',
      preferredDate: '2026-12-27',
      problemDescription: 'Need a 55 inch Sony TV mounted in the living room and cables hidden in the wall.',
      status: 'accepted',
      finalAmount: 20,
      paymentStatus: 'unpaid',
      statusHistory: [
        { status: 'requested', changedAt: '2026-12-16T10:00:00.000Z' },
        { status: 'accepted', changedAt: '2026-12-16T11:30:00.000Z' },
      ],
      createdAt: '2026-12-16T10:00:00.000Z',
    },
    {
      _id: 'bkg-1046',
      ticketCode: '#FM-1046',
      serviceId: 'svc-8',
      serviceTitle: 'Laptop Deep Cleaning & Thermal Paste',
      serviceImage: '',
      category: 'Laptop & PC',
      basePrice: 35,
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      customerName: 'Farhan Ahmed',
      customerEmail: 'customer@fixmate.com',
      customerPhone: '01611-223344',
      address: 'House 12, Road 7, Sector 4, Uttara, Dhaka',
      preferredDate: '2026-12-22',
      problemDescription: 'Laptop gets very hot and shuts down while gaming after 20 minutes.',
      status: 'in-progress',
      finalAmount: 35,
      paymentStatus: 'unpaid',
      statusHistory: [
        { status: 'requested', changedAt: '2026-12-14T08:30:00.000Z' },
        { status: 'accepted', changedAt: '2026-12-14T10:00:00.000Z' },
        { status: 'in-progress', changedAt: '2026-12-15T13:20:00.000Z' },
      ],
      createdAt: '2026-12-14T08:30:00.000Z',
    },
    {
      _id: 'bkg-1045',
      ticketCode: '#FM-1045',
      serviceId: 'svc-9',
      serviceTitle: 'Smartphone Screen Replacement',
      serviceImage: '',
      category: 'Smartphone',
      basePrice: 55,
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      customerName: 'Farhan Ahmed',
      customerEmail: 'customer@fixmate.com',
      customerPhone: '01611-223344',
      address: 'House 12, Road 7, Sector 4, Uttara, Dhaka',
      preferredDate: '2026-12-10',
      problemDescription: 'Dropped my Samsung A54, screen cracked and touch does not work on the left side.',
      status: 'completed',
      finalAmount: 55,
      paymentStatus: 'unpaid',
      statusHistory: [
        { status: 'requested', changedAt: '2026-12-09T09:15:00.000Z' },
        { status: 'accepted', changedAt: '2026-12-09T10:05:00.000Z' },
        { status: 'in-progress', changedAt: '2026-12-10T11:00:00.000Z' },
        { status: 'completed', changedAt: '2026-12-10T12:10:00.000Z' },
      ],
      createdAt: '2026-12-09T09:15:00.000Z',
    },
    {
      _id: 'bkg-1044',
      ticketCode: '#FM-1044',
      serviceId: 'svc-1',
      serviceTitle: 'Refrigerator Gas Recharge',
      serviceImage: '',
      category: 'Refrigerator',
      basePrice: 35,
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      customerName: 'Farhan Ahmed',
      customerEmail: 'customer@fixmate.com',
      customerPhone: '01611-223344',
      address: 'House 12, Road 7, Sector 4, Uttara, Dhaka',
      preferredDate: '2026-11-28',
      problemDescription: 'Freezer compartment is cool but lower fridge cabin is not staying cold.',
      status: 'completed',
      finalAmount: 37,
      paymentStatus: 'paid',
      statusHistory: [
        { status: 'requested', changedAt: '2026-11-26T10:00:00.000Z' },
        { status: 'accepted', changedAt: '2026-11-26T12:00:00.000Z' },
        { status: 'in-progress', changedAt: '2026-11-28T09:30:00.000Z' },
        { status: 'completed', changedAt: '2026-11-28T11:45:00.000Z' },
        { status: 'paid', changedAt: '2026-11-28T12:05:00.000Z' },
      ],
      review: {
        rating: 5,
        comment: 'Nusrat arrived on time, fixed a pinhole leak, and the fridge cools like new.',
        createdAt: '2026-11-28T13:00:00.000Z',
      },
      createdAt: '2026-11-26T10:00:00.000Z',
    },
    {
      _id: 'bkg-1043',
      ticketCode: '#FM-1043',
      serviceId: 'svc-11',
      serviceTitle: 'Phone Battery Replacement',
      serviceImage: '',
      category: 'Smartphone',
      basePrice: 25,
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      customerName: 'Farhan Ahmed',
      customerEmail: 'customer@fixmate.com',
      customerPhone: '01611-223344',
      address: 'House 12, Road 7, Sector 4, Uttara, Dhaka',
      preferredDate: '2026-11-20',
      problemDescription: 'Spare phone battery drains from 80% to 15% in under an hour.',
      status: 'completed',
      finalAmount: 25,
      paymentStatus: 'paid',
      statusHistory: [
        { status: 'requested', changedAt: '2026-11-19T14:00:00.000Z' },
        { status: 'accepted', changedAt: '2026-11-19T15:00:00.000Z' },
        { status: 'in-progress', changedAt: '2026-11-20T10:00:00.000Z' },
        { status: 'completed', changedAt: '2026-11-20T10:45:00.000Z' },
        { status: 'paid', changedAt: '2026-11-20T11:10:00.000Z' },
      ],
      review: {
        rating: 5,
        comment: 'Super fast 40-minute replacement and clear pricing.',
        createdAt: '2026-11-20T12:00:00.000Z',
      },
      createdAt: '2026-11-19T14:00:00.000Z',
    },
    {
      _id: 'bkg-1042',
      ticketCode: '#FM-1042',
      serviceId: 'svc-6',
      serviceTitle: 'House Wiring Fault Finding',
      serviceImage: '',
      category: 'Electrical',
      basePrice: 30,
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      customerName: 'Farhan Ahmed',
      customerEmail: 'customer@fixmate.com',
      customerPhone: '01611-223344',
      address: 'House 12, Road 7, Sector 4, Uttara, Dhaka',
      preferredDate: '2026-11-15',
      problemDescription: 'Kitchen breaker tripped twice when running microwave and kettle together.',
      status: 'cancelled',
      finalAmount: 30,
      paymentStatus: 'unpaid',
      statusHistory: [
        { status: 'requested', changedAt: '2026-11-12T08:00:00.000Z' },
        { status: 'cancelled', changedAt: '2026-11-12T11:00:00.000Z' },
      ],
      createdAt: '2026-11-12T08:00:00.000Z',
    },
    {
      _id: 'bkg-1051',
      ticketCode: '#FM-1051',
      serviceId: 'svc-11',
      serviceTitle: 'Phone Battery Replacement',
      serviceImage: '',
      category: 'Smartphone',
      basePrice: 25,
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      customerName: 'Sadia Rahman',
      customerEmail: 'sadia@fixmate.com',
      customerPhone: '01733-556677',
      address: 'Flat 5B, Road 11, Banani, Dhaka',
      preferredDate: '2026-12-28',
      problemDescription: 'iPhone 12 battery health is at 74% and it dies abruptly by evening.',
      status: 'requested',
      finalAmount: 25,
      paymentStatus: 'unpaid',
      statusHistory: [{ status: 'requested', changedAt: '2026-12-19T11:20:00.000Z' }],
      createdAt: '2026-12-19T11:20:00.000Z',
    },
    {
      _id: 'bkg-1052',
      ticketCode: '#FM-1052',
      serviceId: 'svc-12',
      serviceTitle: 'Laptop Motherboard Diagnosis & Repair',
      serviceImage: '',
      category: 'Laptop & PC',
      basePrice: 80,
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      customerName: 'Tanvir Hasan',
      customerEmail: 'tanvir@fixmate.com',
      customerPhone: '01555-121212',
      address: 'Block C, Mohammadpur, Dhaka',
      preferredDate: '2026-12-27',
      problemDescription: 'Dell Inspiron does not power on at all, no lights when charger is connected.',
      status: 'requested',
      finalAmount: 80,
      paymentStatus: 'unpaid',
      statusHistory: [{ status: 'requested', changedAt: '2026-12-19T14:40:00.000Z' }],
      createdAt: '2026-12-19T14:40:00.000Z',
    },
    {
      _id: 'bkg-1041',
      ticketCode: '#FM-1041',
      serviceId: 'svc-10',
      serviceTitle: 'Split AC Installation & Uninstallation',
      serviceImage: '',
      category: 'AC',
      basePrice: 75,
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      customerName: 'Sadia Rahman',
      customerEmail: 'sadia@fixmate.com',
      customerPhone: '01733-556677',
      address: 'Flat 5B, Road 11, Banani, Dhaka',
      preferredDate: '2026-11-18',
      problemDescription: 'Relocating a 2-ton Daikin split AC from study to master bedroom.',
      status: 'completed',
      finalAmount: 75,
      paymentStatus: 'paid',
      statusHistory: [
        { status: 'requested', changedAt: '2026-11-16T09:00:00.000Z' },
        { status: 'accepted', changedAt: '2026-11-16T10:30:00.000Z' },
        { status: 'in-progress', changedAt: '2026-11-18T09:00:00.000Z' },
        { status: 'completed', changedAt: '2026-11-18T12:15:00.000Z' },
        { status: 'paid', changedAt: '2026-11-18T12:30:00.000Z' },
      ],
      review: {
        rating: 5,
        comment: 'Neat copper piping, zero wall mess, and vacuum-purged properly.',
        createdAt: '2026-11-18T14:00:00.000Z',
      },
      createdAt: '2026-11-16T09:00:00.000Z',
    },
    {
      _id: 'bkg-1040',
      ticketCode: '#FM-1040',
      serviceId: 'svc-4',
      serviceTitle: 'LED TV Backlight Repair',
      serviceImage: '',
      category: 'TV',
      basePrice: 70,
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      customerName: 'Tanvir Hasan',
      customerEmail: 'tanvir@fixmate.com',
      customerPhone: '01555-121212',
      address: 'Block C, Mohammadpur, Dhaka',
      preferredDate: '2026-11-14',
      problemDescription: '43-inch Samsung LED TV has audio working but display went completely dark.',
      status: 'completed',
      finalAmount: 70,
      paymentStatus: 'paid',
      statusHistory: [
        { status: 'requested', changedAt: '2026-11-12T10:00:00.000Z' },
        { status: 'accepted', changedAt: '2026-11-12T11:00:00.000Z' },
        { status: 'in-progress', changedAt: '2026-11-14T10:00:00.000Z' },
        { status: 'completed', changedAt: '2026-11-14T17:00:00.000Z' },
        { status: 'paid', changedAt: '2026-11-14T17:30:00.000Z' },
      ],
      review: {
        rating: 5,
        comment: 'Replaced all LED strips cleanly and showed me the brightness test before billing.',
        createdAt: '2026-11-14T18:00:00.000Z',
      },
      createdAt: '2026-11-12T10:00:00.000Z',
    },
    {
      _id: 'bkg-1039',
      ticketCode: '#FM-1039',
      serviceId: 'svc-7',
      serviceTitle: 'AC Servicing & Gas Refill',
      serviceImage: '',
      category: 'AC',
      basePrice: 40,
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      customerName: 'Sadia Rahman',
      customerEmail: 'sadia@fixmate.com',
      customerPhone: '01733-556677',
      address: 'Flat 5B, Road 11, Banani, Dhaka',
      preferredDate: '2026-11-05',
      problemDescription: 'Annual summer foam cleaning and R32 refrigerant pressure check.',
      status: 'completed',
      finalAmount: 42,
      paymentStatus: 'paid',
      statusHistory: [
        { status: 'requested', changedAt: '2026-11-03T10:00:00.000Z' },
        { status: 'accepted', changedAt: '2026-11-03T12:00:00.000Z' },
        { status: 'in-progress', changedAt: '2026-11-05T10:00:00.000Z' },
        { status: 'completed', changedAt: '2026-11-05T12:00:00.000Z' },
        { status: 'paid', changedAt: '2026-11-05T12:20:00.000Z' },
      ],
      review: {
        rating: 5,
        comment: 'Airflow doubled after the foam jet wash. Highly recommended!',
        createdAt: '2026-11-05T13:10:00.000Z',
      },
      createdAt: '2026-11-03T10:00:00.000Z',
    },
  ];

  const payments: PaymentRecord[] = [
    {
      _id: 'pay-1',
      bookingId: 'bkg-1044',
      ticketCode: '#FM-1044',
      type: 'repair',
      serviceTitle: 'Refrigerator Gas Recharge',
      customerName: 'Farhan Ahmed',
      customerEmail: 'customer@fixmate.com',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      amount: 37,
      currency: 'usd',
      transactionId: 'pi_3QFixMate1044A9X',
      stripeSessionId: 'cs_test_seed_1044',
      paymentStatus: 'paid',
      paidAt: '2026-11-28T12:05:00.000Z',
    },
    {
      _id: 'pay-2',
      bookingId: 'bkg-1043',
      ticketCode: '#FM-1043',
      type: 'repair',
      serviceTitle: 'Phone Battery Replacement',
      customerName: 'Farhan Ahmed',
      customerEmail: 'customer@fixmate.com',
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      amount: 25,
      currency: 'usd',
      transactionId: 'pi_3QFixMate1043B2K',
      stripeSessionId: 'cs_test_seed_1043',
      paymentStatus: 'paid',
      paidAt: '2026-11-20T11:10:00.000Z',
    },
    {
      _id: 'pay-3',
      bookingId: 'bkg-1041',
      ticketCode: '#FM-1041',
      type: 'repair',
      serviceTitle: 'Split AC Installation & Uninstallation',
      customerName: 'Sadia Rahman',
      customerEmail: 'sadia@fixmate.com',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      amount: 75,
      currency: 'usd',
      transactionId: 'pi_3QFixMate1041C7M',
      stripeSessionId: 'cs_test_seed_1041',
      paymentStatus: 'paid',
      paidAt: '2026-11-18T12:30:00.000Z',
    },
    {
      _id: 'pay-4',
      bookingId: 'bkg-1040',
      ticketCode: '#FM-1040',
      type: 'repair',
      serviceTitle: 'LED TV Backlight Repair',
      customerName: 'Tanvir Hasan',
      customerEmail: 'tanvir@fixmate.com',
      technicianName: 'Rahim Uddin',
      technicianEmail: 'rahim.tech@fixmate.com',
      amount: 70,
      currency: 'usd',
      transactionId: 'pi_3QFixMate1040D4P',
      stripeSessionId: 'cs_test_seed_1040',
      paymentStatus: 'paid',
      paidAt: '2026-11-14T17:30:00.000Z',
    },
    {
      _id: 'pay-5',
      bookingId: 'bkg-1039',
      ticketCode: '#FM-1039',
      type: 'repair',
      serviceTitle: 'AC Servicing & Gas Refill',
      customerName: 'Sadia Rahman',
      customerEmail: 'sadia@fixmate.com',
      technicianName: 'Nusrat Jahan',
      technicianEmail: 'nusrat.tech@fixmate.com',
      amount: 42,
      currency: 'usd',
      transactionId: 'pi_3QFixMate1039E1Q',
      stripeSessionId: 'cs_test_seed_1039',
      paymentStatus: 'paid',
      paidAt: '2026-11-05T12:20:00.000Z',
    },
    {
      _id: 'pay-6',
      bookingId: 'sub-pro-rahim',
      ticketCode: '#PRO-001',
      type: 'pro_subscription',
      serviceTitle: 'Verified Pro Technician Plan',
      customerName: 'Rahim Uddin',
      customerEmail: 'rahim.tech@fixmate.com',
      technicianName: 'FixMate Platform',
      technicianEmail: 'admin@fixmate.com',
      amount: 19,
      currency: 'usd',
      transactionId: 'pi_3QFixMatePro001R',
      stripeSessionId: 'cs_test_seed_pro_rahim',
      paymentStatus: 'paid',
      paidAt: '2026-10-01T09:00:00.000Z',
    },
  ];

  return {
    users,
    services,
    bookings,
    payments,
    checkoutSessions: [],
    nextTicketNumber: 1053,
  };
}

export function getDb(): FixMateDatabase {
  if (dbCache) return dbCache;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      dbCache = JSON.parse(raw) as FixMateDatabase;
      return dbCache;
    }
  } catch (err) {
    console.error('Failed to read FixMate DB, re-seeding:', err);
  }
  dbCache = createSeedDatabase();
  saveDb(dbCache);
  return dbCache;
}

export function saveDb(db: FixMateDatabase): void {
  dbCache = db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function toPublicUser(user: StoredUser): UserPublic {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role,
    phone: user.phone,
    area: user.area,
    bio: user.bio,
    plan: user.plan,
    createdAt: user.createdAt,
  };
}

export function getUserById(id: string): StoredUser | undefined {
  return getDb().users.find((u) => u._id === id);
}

export function getUserByEmail(email: string): StoredUser | undefined {
  const lower = email.toLowerCase();
  return getDb().users.find((u) => u.email.toLowerCase() === lower);
}

export function enrichService(service: RepairService, db: FixMateDatabase): RepairService {
  const tech = db.users.find(
    (u) => u.email.toLowerCase() === service.technicianEmail.toLowerCase()
  );
  const serviceReviews = db.bookings
    .filter((b) => b.serviceId === service._id && b.review)
    .map((b) => b.review!);
  const reviewCount = serviceReviews.length;
  const averageRating =
    reviewCount > 0
      ? Number((serviceReviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount).toFixed(1))
      : undefined;

  return {
    ...service,
    technicianName: tech?.name || service.technicianName,
    technicianImage: tech?.image || '',
    technicianPlan: (tech?.plan as TechnicianPlan) || 'free',
    averageRating,
    reviewCount,
  };
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}

export function updateUserRole(userId: string, role: UserRole): StoredUser | null {
  const db = getDb();
  const user = db.users.find((u) => u._id === userId);
  if (!user) return null;
  user.role = role;
  saveDb(db);
  return user;
}
