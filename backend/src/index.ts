import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { ClientToServerEvents, ServerToClientEvents } from '@hanazoverse/shared';
import { RoomManager } from './RoomManager';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
        origin: "*", // Adjust for production
        methods: ["GET", "POST"]
    }
});

const PORT = 3000;
const roomManager = new RoomManager();

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('create_room', () => {
        try {
            const room = roomManager.createRoom(socket.id);
            socket.join(room.id);
            socket.emit('room_created', room.id);
            socket.emit('room_joined', room.id, room.players);
            console.log(`Room created: ${room.id} by ${socket.id}`);
        } catch (e: any) {
            socket.emit('error', e.message);
        }
    });

    socket.on('join_room', (roomId) => {
        try {
            const room = roomManager.joinRoom(roomId, socket.id);
            socket.join(room.id);
            socket.emit('room_joined', room.id, room.players);
            socket.to(room.id).emit('player_joined', room.players[room.players.length - 1]);
            if (room.gameState.isPlaying) {
                socket.emit('state_update', room.gameState);
            }
            console.log(`User ${socket.id} joined room ${roomId}`);
        } catch (e: any) {
            socket.emit('error', e.message);
        }
    });

    socket.on('start_game', () => {
        try {
            const room = Array.from(roomManager['rooms'].values()).find(r => r.players.some(p => p.id === socket.id));
            if (!room) throw new Error('Not in a room');

            const updatedRoom = roomManager.startGame(room.id, socket.id);
            io.to(updatedRoom.id).emit('game_started', updatedRoom.gameState);
            // Also sync players (hand updated)
            // We should probably emit room_update or similar, strictly speaking.
            // For now, let's re-emit room_joined-ish data or just handle hands separately?
            // Simplification: Emit state_update everywhere.
            // Note: Players need to see their own hand. 
            // Current event `state_update` only sends GameState (no players).
            // I should update players too.
            // Let's emit `room_joined` again to refresh players? Or a new `players_update`?
            // Re-using `room_joined` is a hack but works for full refresh.
            io.to(updatedRoom.id).emit('room_joined', updatedRoom.id, updatedRoom.players);
            io.to(updatedRoom.id).emit('state_update', updatedRoom.gameState);

            console.log(`Game started in room ${room.id}`);
        } catch (e: any) {
            socket.emit('error', e.message);
        }
    });

    socket.on('end_turn', () => {
        try {
            const room = Array.from(roomManager['rooms'].values()).find(r => r.players.some(p => p.id === socket.id));
            if (!room) throw new Error('Not in a room');

            const updatedRoom = roomManager.switchTurn(room.id, socket.id);
            io.to(updatedRoom.id).emit('state_update', updatedRoom.gameState);
        } catch (e: any) {
            socket.emit('error', e.message);
        }
    });

    socket.on('play_card', (cardId) => {
        try {
            const room = Array.from(roomManager['rooms'].values()).find(r => r.players.some(p => p.id === socket.id));
            if (!room) throw new Error('Not in a room');

            const { room: updatedRoom, description } = roomManager.playCard(room.id, socket.id, cardId);

            // Emit updates
            io.to(updatedRoom.id).emit('state_update', updatedRoom.gameState);
            // Sync players (HP, Hand)
            io.to(updatedRoom.id).emit('room_joined', updatedRoom.id, updatedRoom.players);
            // Notification
            const player = updatedRoom.players.find(p => p.id === socket.id);
            io.to(updatedRoom.id).emit('card_played', socket.id, player?.name || 'Unknown', description);

        } catch (e: any) {
            socket.emit('error', e.message);
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

app.get('/', (req, res) => {
    res.send('Hanazoverse Backend Running');
});

httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
