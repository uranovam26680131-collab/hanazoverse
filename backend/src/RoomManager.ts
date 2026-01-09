import { Room, Player } from '@hanazoverse/shared';

export class RoomManager {
    private rooms: Map<string, Room> = new Map();

    createRoom(hostId: string): Room {
        const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        const host: Player = {
            id: hostId,
            name: `Player ${hostId.substring(0, 4)}`, // Simple default name
            hp: 20,
            hand: []
        };

        const room: Room = {
            id: roomId,
            players: [host],
            maxPlayers: 2,
            gameState: {
                isPlaying: false,
                activePlayerId: null,
                winnerId: null,
                turn: 0
            }
        };

        this.rooms.set(roomId, room);
        return room;
    }

    joinRoom(roomId: string, playerId: string): Room {
        const room = this.rooms.get(roomId);
        if (!room) {
            throw new Error('Room not found');
        }

        if (room.players.length >= room.maxPlayers) {
            throw new Error('Room is full');
        }

        if (room.players.some(p => p.id === playerId)) {
            return room;
        }

        const newPlayer: Player = {
            id: playerId,
            name: `Player ${playerId.substring(0, 4)}`,
            hp: 20,
            hand: []
        };

        room.players.push(newPlayer);
        return room;
    }

    startGame(roomId: string, requesterId: string): Room {
        const room = this.rooms.get(roomId);
        if (!room) throw new Error('Room not found');
        if (room.players[0].id !== requesterId) throw new Error('Only host can start game');
        if (room.players.length < 2) throw new Error('Need 2 players to start');

        // Simple Dummy Init: Deal 3 dummy cards
        room.players.forEach(p => {
            p.hand = [
                { id: 'c1', name: 'Strike', power: 3 },
                { id: 'c2', name: 'Shield', power: 0 },
                { id: 'c3', name: 'Heal', power: 0 }
            ];
            p.hp = 20;
        });

        const startingPlayerIndex = Math.floor(Math.random() * room.players.length);
        room.gameState = {
            isPlaying: true,
            activePlayerId: room.players[startingPlayerIndex].id,
            winnerId: null,
            turn: 1
        };

        return room;
    }

    switchTurn(roomId: string, requesterId: string): Room {
        const room = this.rooms.get(roomId);
        if (!room) throw new Error('Room not found');
        if (!room.gameState.isPlaying) throw new Error('Game not started');
        if (room.gameState.activePlayerId !== requesterId) throw new Error('Not your turn');

        const currentIndex = room.players.findIndex(p => p.id === requesterId);
        const nextIndex = (currentIndex + 1) % room.players.length;

        room.gameState.activePlayerId = room.players[nextIndex].id;
        room.gameState.turn++;

        return room;
    }

    playCard(roomId: string, requesterId: string, cardId: string): { room: Room, description: string } {
        const room = this.rooms.get(roomId);
        if (!room) throw new Error('Room not found');
        if (!room.gameState.isPlaying) throw new Error('Game not started');
        if (room.gameState.activePlayerId !== requesterId) throw new Error('Not your turn');

        const player = room.players.find(p => p.id === requesterId);
        if (!player) throw new Error('Player not found');

        const cardIndex = player.hand.findIndex(c => c.id === cardId);
        if (cardIndex === -1) throw new Error('Card not in hand');

        const card = player.hand[cardIndex];
        const opponent = room.players.find(p => p.id !== requesterId); // Assumes 2 players

        let description = '';

        // Effect Logic
        if (card.name === 'Strike') {
            if (opponent) {
                opponent.hp -= card.power;
                description = `dealt ${card.power} damage to ${opponent.name}`;
            }
        } else if (card.name === 'Heal') {
            player.hp += 5; // Fixed heal amount for now
            if (player.hp > 20) player.hp = 20;
            description = `healed 5 HP`;
        } else if (card.name === 'Shield') {
            // For MVP, Shield is a small heal or placeholder. 
            // Let's make it "+3 Armor" conceptually, but implemented as Heal 3 for now to match plan simplicity
            // Implementation Plan said: "Shield (Heal 3)"
            player.hp += 3;
            if (player.hp > 20) player.hp = 20;
            description = `gained 3 shield (healed)`;
        } else {
            description = `played ${card.name}`;
        }

        // Remove card from hand
        player.hand.splice(cardIndex, 1);

        // Win Condition Check (Basic)
        if (opponent && opponent.hp <= 0) {
            room.gameState.isPlaying = false;
            room.gameState.winnerId = player.id;
            description += ' and WON the game!';
        }

        return { room, description };
    }

    getRoom(roomId: string): Room | undefined {
        return this.rooms.get(roomId);
    }
}
