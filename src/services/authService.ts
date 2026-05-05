import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { createDocument, addDocument } from '../lib/db';
import { doc, getDoc } from 'firebase/firestore';

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  return await signInWithPopup(auth, provider);
}

export async function checkAndInitializeProfile(uid: string, email: string | null, fullName: string = 'Marceneiro', workshopName: string = 'Minha Marcenaria') {
  const profileRef = doc(db, 'users', uid);
  const profileSnap = await getDoc(profileRef);
  
  if (profileSnap.exists()) {
    return; // Already initialized
  }

  const now = Date.now();

  // Create User Profile
  await createDocument(`users`, uid, {
    fullName,
    email: email || '',
    createdAt: now,
    updatedAt: now,
  });

  // Create Workshop
  await createDocument(`users/${uid}/workshop`, 'main', {
    name: workshopName,
    responsibleName: fullName,
    document: '',
    phone: '',
    whatsapp: '',
    email: email || '',
    address: '',
    city: '',
    state: '',
    pix: '',
    logoUrl: '',
    defaultDeliveryTime: '15 dias úteis',
    defaultWarranty: '90 dias contra defeitos de fabricação',
    defaultTerms: 'A produção inicia após a confirmação do pagamento e assinatura do contrato.',
    commercialNotes: '',
    createdAt: now,
    updatedAt: now,
  });

  // Create Calculation Settings
  await createDocument(`users/${uid}/settings`, 'calculation', {
    profitMargin: 30,
    materialLossPercentage: 10,
    taxPercentage: 0,
    commissionPercentage: 0,
    defaultLaborCost: 0,
    administrativeCost: 0,
    maxDiscountPercentage: 10,
    minimumQuoteValue: 0,
    roundingType: 'none',
    createdAt: now,
    updatedAt: now,
  });

  // Example Materials
  const materials = [
    { name: 'MDF Branco 15mm', category: 'MDF', unit: 'Chapa', unitCost: 180, supplier: '', sku: '', color: 'Branco', thickness: '15mm', notes: '', active: true },
    { name: 'MDF Amadeirado 18mm', category: 'MDF', unit: 'Chapa', unitCost: 320, supplier: '', sku: '', color: 'Amadeirado', thickness: '18mm', notes: '', active: true },
    { name: 'Fita de borda branca', category: 'Fita de borda', unit: 'Metro', unitCost: 1.5, supplier: '', sku: '', color: 'Branca', thickness: '1mm', notes: '', active: true },
    { name: 'Dobradiça slow motion', category: 'Dobradiça', unit: 'Unidade', unitCost: 8, supplier: '', sku: '', color: '', thickness: '', notes: '', active: true },
    { name: 'Corrediça telescópica', category: 'Corrediça', unit: 'Par', unitCost: 25, supplier: '', sku: '', color: '', thickness: '', notes: '', active: true },
    { name: 'Puxador perfil alumínio', category: 'Puxador', unit: 'Metro', unitCost: 45, supplier: '', sku: '', color: 'Inox', thickness: '', notes: '', active: true },
  ];

  for (const m of materials) {
    await addDocument(`users/${uid}/materials`, { ...m, createdAt: now, updatedAt: now });
  }

  // Example Installment Rates
  const rates = [
    { name: 'Pix à vista', paymentMethod: 'Pix', installments: 1, percentageRate: 0, fixedRate: 0, active: true },
    { name: 'Dinheiro à vista', paymentMethod: 'Dinheiro', installments: 1, percentageRate: 0, fixedRate: 0, active: true },
    { name: 'Cartão 1x', paymentMethod: 'Cartão de crédito', installments: 1, percentageRate: 3.5, fixedRate: 0, active: true },
    { name: 'Cartão 2x', paymentMethod: 'Cartão de crédito', installments: 2, percentageRate: 5, fixedRate: 0, active: true },
    { name: 'Cartão 3x', paymentMethod: 'Cartão de crédito', installments: 3, percentageRate: 6.5, fixedRate: 0, active: true },
    { name: 'Cartão 6x', paymentMethod: 'Cartão de crédito', installments: 6, percentageRate: 9.9, fixedRate: 0, active: true },
    { name: 'Cartão 10x', paymentMethod: 'Cartão de crédito', installments: 10, percentageRate: 14.9, fixedRate: 0, active: true },
  ];

  for (const r of rates) {
    await addDocument(`users/${uid}/installmentRates`, { ...r, createdAt: now, updatedAt: now });
  }
}

export async function login(email: string, pass: string) {
  return await signInWithEmailAndPassword(auth, email, pass);
}

export async function resetPassword(email: string) {
  return await sendPasswordResetEmail(auth, email);
}

export async function register(email: string, pass: string, fullName: string, workshopName: string) {
  const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
  const uid = userCredential.user.uid;
  const now = Date.now();

  // Create User Profile
  await createDocument(`users`, uid, {
    fullName,
    email,
    createdAt: now,
    updatedAt: now,
  });

  // Create Workshop
  await createDocument(`users/${uid}/workshop`, 'main', {
    name: workshopName,
    responsibleName: fullName,
    document: '',
    phone: '',
    whatsapp: '',
    email,
    address: '',
    city: '',
    state: '',
    pix: '',
    logoUrl: '',
    defaultDeliveryTime: '15 dias úteis',
    defaultWarranty: '90 dias contra defeitos de fabricação',
    defaultTerms: 'A produção inicia após a confirmação do pagamento e assinatura do contrato.',
    commercialNotes: '',
    createdAt: now,
    updatedAt: now,
  });

  // Create Calculation Settings
  await createDocument(`users/${uid}/settings`, 'calculation', {
    profitMargin: 30,
    materialLossPercentage: 10,
    taxPercentage: 0,
    commissionPercentage: 0,
    defaultLaborCost: 0,
    administrativeCost: 0,
    maxDiscountPercentage: 10,
    minimumQuoteValue: 0,
    roundingType: 'none',
    createdAt: now,
    updatedAt: now,
  });

  // Example Materials
  const materials = [
    { name: 'MDF Branco 15mm', category: 'MDF', unit: 'Chapa', unitCost: 180, supplier: '', sku: '', color: 'Branco', thickness: '15mm', notes: '', active: true },
    { name: 'MDF Amadeirado 18mm', category: 'MDF', unit: 'Chapa', unitCost: 320, supplier: '', sku: '', color: 'Amadeirado', thickness: '18mm', notes: '', active: true },
    { name: 'Fita de borda branca', category: 'Fita de borda', unit: 'Metro', unitCost: 1.5, supplier: '', sku: '', color: 'Branca', thickness: '1mm', notes: '', active: true },
    { name: 'Dobradiça slow motion', category: 'Dobradiça', unit: 'Unidade', unitCost: 8, supplier: '', sku: '', color: '', thickness: '', notes: '', active: true },
    { name: 'Corrediça telescópica', category: 'Corrediça', unit: 'Par', unitCost: 25, supplier: '', sku: '', color: '', thickness: '', notes: '', active: true },
    { name: 'Puxador perfil alumínio', category: 'Puxador', unit: 'Metro', unitCost: 45, supplier: '', sku: '', color: 'Inox', thickness: '', notes: '', active: true },
  ];

  for (const m of materials) {
    await addDocument(`users/${uid}/materials`, { ...m, createdAt: now, updatedAt: now });
  }

  // Example Installment Rates
  const rates = [
    { name: 'Pix à vista', paymentMethod: 'Pix', installments: 1, percentageRate: 0, fixedRate: 0, active: true },
    { name: 'Dinheiro à vista', paymentMethod: 'Dinheiro', installments: 1, percentageRate: 0, fixedRate: 0, active: true },
    { name: 'Cartão 1x', paymentMethod: 'Cartão de crédito', installments: 1, percentageRate: 3.5, fixedRate: 0, active: true },
    { name: 'Cartão 2x', paymentMethod: 'Cartão de crédito', installments: 2, percentageRate: 5, fixedRate: 0, active: true },
    { name: 'Cartão 3x', paymentMethod: 'Cartão de crédito', installments: 3, percentageRate: 6.5, fixedRate: 0, active: true },
    { name: 'Cartão 6x', paymentMethod: 'Cartão de crédito', installments: 6, percentageRate: 9.9, fixedRate: 0, active: true },
    { name: 'Cartão 10x', paymentMethod: 'Cartão de crédito', installments: 10, percentageRate: 14.9, fixedRate: 0, active: true },
  ];

  for (const r of rates) {
    await addDocument(`users/${uid}/installmentRates`, { ...r, createdAt: now, updatedAt: now });
  }

  return userCredential;
}
