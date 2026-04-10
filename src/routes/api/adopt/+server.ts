import { json } from '@sveltejs/kit';
import { adoptPet } from '$lib/services/petService';

export async function POST({ request, locals }) {
	const { petId } = await request.json();
	const user = locals.user;

	if (!user) return new Response('Unauthorized', { status: 401 });

	try {
		await adoptPet(petId, user.id);
		return json({ success: true });
	} catch (err) {
		return json({ error: err.message }, { status: 400 });
	}
}
