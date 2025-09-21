// script.js
class Vehicle {
    constructor(type, direction, lane) {
        this.type = type;
        this.direction = direction;
        this.lane = lane;
        this.speed = this.getRandomSpeed();
        this.position = this.getStartPosition();
        this.waitTime = 0;
        this.isWaiting = false;
        this.element = this.createElement();
    }

    getRandomSpeed() {
        const speeds = { car: 60, truck: 45, bus: 50 };
        return speeds[this.type] + Math.random() * 20 - 10;
    }

    getStartPosition() {
        switch (this.direction) {
            case 'north': return { x: 25, y: 400 };
            case 'south': return { x: 25, y: -35 };
            case 'east': return { x: -35, y: 25 };
            case 'west': return { x: 400, y: 25 };
        }
    }

    createElement() {
        const div = document.createElement('div');
        div.className = `vehicle ${this.type}`;
        div.style.left = `${this.position.x}px`;
        div.style.top = `${this.position.y}px`;
        return div;
    }

    move(canMove) {
        if (!canMove && this.isNearIntersection()) {
            this.isWaiting = true;
            this.waitTime++;
            return;
        }

        this.isWaiting = false;
        const moveDistance = (this.speed / 3600) * 100; // Pixels per frame

        switch (this.direction) {
            case 'north':
                this.position.y -= moveDistance;
                break;
            case 'south':
                this.position.y += moveDistance;
                break;
            case 'east':
                this.position.x += moveDistance;
                break;
            case 'west':
                this.position.x -= moveDistance;
                break;
        }

        this.element.style.left = `${this.position.x}px`;
        this.element.style.top = `${this.position.y}px`;
    }

    isNearIntersection() {
        const intersectionBounds = { x1: 140, y1: 140, x2: 260, y2: 260 };
        const buffer = 50;

        switch (this.direction) {
            case 'north':
                return this.position.y <= intersectionBounds.y2 + buffer && this.position.y >= intersectionBounds.y2;
            case 'south':
                return this.position.y >= intersectionBounds.y1 - buffer && this.position.y <= intersectionBounds.y1;
            case 'east':
                return this.position.x >= intersectionBounds.x1 - buffer && this.position.x <= intersectionBounds.x1;
            case 'west':
                return this.position.x <= intersectionBounds.x2 + buffer && this.position.x >= intersectionBounds.x2;
        }
        return false;
    }

    isOutOfBounds() {
        return this.position.x < -50 || this.position.x > 450 || 
               this.position.y < -50 || this.position.y > 450;
    }
}

class Sensor {
    constructor(direction, element) {
        this.direction = direction;
        this.element = element;
        this.isActive = false;
        this.vehicleCount = 0;
    }

    update(vehicles) {
        this.vehicleCount = vehicles.filter(vehicle => 
            vehicle.direction === this.direction && vehicle.isNearIntersection()
        ).length;

        this.isActive = this.vehicleCount > 0;
        this.element.classList.toggle('active', this.isActive);
    }

    getTrafficDensity() {
        return Math.min(this.vehicleCount, 10) / 10; // Normalized to 0-1
    }
}

class TrafficLight {
    constructor(direction, redEl, yellowEl, greenEl) {
        this.direction = direction;
        this.redEl = redEl;
        this.yellowEl = yellowEl;
        this.greenEl = greenEl;
        this.currentState = 'red';
        this.updateDisplay();
    }

    setState(state) {
        this.currentState = state;
        this.updateDisplay();
    }

    updateDisplay() {
        this.redEl.classList.toggle('active', this.currentState === 'red');
        this.yellowEl.classList.toggle('active', this.currentState === 'yellow');
        this.greenEl.classList.toggle('active', this.currentState === 'green');
    }

    canVehiclesPass() {
        return this.currentState === 'green';
    }
}

class Timer {
    constructor() {
        this.currentTime = 0;
        this.isRunning = false;
    }

    start() {
        this.isRunning = true;
    }

    stop() {
        this.isRunning = false;
    }

    reset() {
        this.currentTime = 0;
    }

    tick() {
        if (this.isRunning) {
            this.currentTime++;
        }
    }

    getTime() {
        return this.currentTime;
    }
}

class TrafficController {
    constructor() {
        this.vehicles = [];
        this.sensors = this.initializeSensors();
        this.trafficLights = this.initializeTrafficLights();
        this.timer = new Timer();
        this.currentPhase = 'ns-green'; // ns-green, ns-yellow, ew-green, ew-yellow
        this.phaseTimer = 0;
        this.isRunning = false;
        this.statistics = {
            vehiclesPassed: 0,
            totalWaitTime: 0,
            totalVehicles: 0
        };
        
        this.settings = {
            greenTime: 15,
            yellowTime: 3,
            vehicleFrequency: 5
        };

        this.initializeEventListeners();
        this.updateUI();
    }

    initializeSensors() {
        return {
            north: new Sensor('north', document.getElementById('northSensor')),
            south: new Sensor('south', document.getElementById('southSensor')),
            east: new Sensor('east', document.getElementById('eastSensor')),
            west: new Sensor('west', document.getElementById('westSensor'))
        };
    }

    initializeTrafficLights() {
        return {
            ns: new TrafficLight('ns',
                document.getElementById('nsRed'),
                document.getElementById('nsYellow'),
                document.getElementById('nsGreen')
            ),
            ew: new TrafficLight('ew',
                document.getElementById('ewRed'),
                document.getElementById('ewYellow'),
                document.getElementById('ewGreen')
            )
        };
    }

    initializeEventListeners() {
        document.getElementById('startBtn').addEventListener('click', () => this.start());
        document.getElementById('stopBtn').addEventListener('click', () => this.stop());
        document.getElementById('resetBtn').addEventListener('click', () => this.reset());

        // Settings listeners
        const greenTimeSlider = document.getElementById('greenTime');
        const yellowTimeSlider = document.getElementById('yellowTime');
        const vehicleFreqSlider = document.getElementById('vehicleFreq');

        greenTimeSlider.addEventListener('input', (e) => {
            this.settings.greenTime = parseInt(e.target.value);
            document.getElementById('greenTimeValue').textContent = e.target.value;
        });

        yellowTimeSlider.addEventListener('input', (e) => {
            this.settings.yellowTime = parseInt(e.target.value);
            document.getElementById('yellowTimeValue').textContent = e.target.value;
        });

        vehicleFreqSlider.addEventListener('input', (e) => {
            this.settings.vehicleFrequency = parseInt(e.target.value);
            document.getElementById('vehicleFreqValue').textContent = e.target.value;
        });
    }

    start() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.timer.start();
            this.trafficLights.ns.setState('green');
            this.trafficLights.ew.setState('red');
            this.currentPhase = 'ns-green';
            this.phaseTimer = 0;
            this.mainLoop();
        }
    }

    stop() {
        this.isRunning = false;
        this.timer.stop();
    }

    reset() {
        this.stop();
        this.vehicles.forEach(vehicle => vehicle.element.remove());
        this.vehicles = [];
        this.timer.reset();
        this.phaseTimer = 0;
        this.currentPhase = 'ns-green';
        this.statistics = {
            vehiclesPassed: 0,
            totalWaitTime: 0,
            totalVehicles: 0
        };
        this.trafficLights.ns.setState('red');
        this.trafficLights.ew.setState('red');
        this.updateUI();
    }

    mainLoop() {
        if (!this.isRunning) return;

        this.timer.tick();
        this.phaseTimer++;

        // Update sensors
        Object.values(this.sensors).forEach(sensor => sensor.update(this.vehicles));

        // Handle traffic light phases
        this.updateTrafficLightPhase();

        // Spawn new vehicles
        this.spawnVehicles();

        // Move vehicles
        this.moveVehicles();

        // Clean up vehicles that are out of bounds
        this.cleanupVehicles();

        // Update UI
        this.updateUI();

        // Continue the loop
        setTimeout(() => this.mainLoop(), 100); // 10 FPS
    }

    updateTrafficLightPhase() {
        const greenTime = this.settings.greenTime * 10; // Convert to frames (10 FPS)
        const yellowTime = this.settings.yellowTime * 10;

        switch (this.currentPhase) {
            case 'ns-green':
                if (this.phaseTimer >= greenTime) {
                    this.currentPhase = 'ns-yellow';
                    this.trafficLights.ns.setState('yellow');
                    this.phaseTimer = 0;
                }
                break;
            case 'ns-yellow':
                if (this.phaseTimer >= yellowTime) {
                    this.currentPhase = 'ew-green';
                    this.trafficLights.ns.setState('red');
                    this.trafficLights.ew.setState('green');
                    this.phaseTimer = 0;
                }
                break;
            case 'ew-green':
                if (this.phaseTimer >= greenTime) {
                    this.currentPhase = 'ew-yellow';
                    this.trafficLights.ew.setState('yellow');
                    this.phaseTimer = 0;
                }
                break;
            case 'ew-yellow':
                if (this.phaseTimer >= yellowTime) {
                    this.currentPhase = 'ns-green';
                    this.trafficLights.ew.setState('red');
                    this.trafficLights.ns.setState('green');
                    this.phaseTimer = 0;
                }
                break;
        }
    }

    spawnVehicles() {
        const spawnRate = this.settings.vehicleFrequency / 100;
        const directions = ['north', 'south', 'east', 'west'];
        const vehicleTypes = ['car', 'truck', 'bus'];

        directions.forEach(direction => {
            if (Math.random() < spawnRate) {
                const type = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];
                const vehicle = new Vehicle(type, direction, 0);
                this.vehicles.push(vehicle);
                this.statistics.totalVehicles++;

                // Add vehicle to appropriate container
                const containerId = direction + 'Vehicles';
                const container = document.getElementById(containerId);
                if (container) {
                    container.appendChild(vehicle.element);
                }
            }
        });
    }

    moveVehicles() {
        this.vehicles.forEach(vehicle => {
            let canMove = true;

            // Check if vehicle can move based on traffic light
            if (vehicle.isNearIntersection()) {
                if ((vehicle.direction === 'north' || vehicle.direction === 'south')) {
                    canMove = this.trafficLights.ns.canVehiclesPass();
                } else {
                    canMove = this.trafficLights.ew.canVehiclesPass();
                }
            }

            vehicle.move(canMove);

            // Update statistics
            if (vehicle.isWaiting) {
                this.statistics.totalWaitTime++;
            }
        });
    }

    cleanupVehicles() {
        this.vehicles = this.vehicles.filter(vehicle => {
            if (vehicle.isOutOfBounds()) {
                vehicle.element.remove();
                this.statistics.vehiclesPassed++;
                return false;
            }
            return true;
        });
    }

    updateUI() {
        // Update status panel
        document.getElementById('currentPhase').textContent = 
            this.isRunning ? this.currentPhase.replace('-', ' ').toUpperCase() : 'Stopped';
        
        document.getElementById('timer').textContent = 
            Math.floor(this.timer.getTime() / 10) + 's';

        // Count vehicles by direction
        const nsCount = this.vehicles.filter(v => v.direction === 'north' || v.direction === 'south').length;
        const ewCount = this.vehicles.filter(v => v.direction === 'east' || v.direction === 'west').length;

        document.getElementById('nsTraffic').textContent = nsCount;
        document.getElementById('ewTraffic').textContent = ewCount;
        document.getElementById('totalVehicles').textContent = this.statistics.totalVehicles;

        // Calculate average wait time
        const avgWaitTime = this.statistics.totalVehicles > 0 ? 
            Math.floor((this.statistics.totalWaitTime / 10) / this.statistics.totalVehicles) : 0;
        document.getElementById('avgWaitTime').textContent = avgWaitTime + 's';

        // Update statistics
        document.getElementById('vehiclesPassed').textContent = this.statistics.vehiclesPassed;
        
        const avgSpeed = this.vehicles.length > 0 ? 
            Math.floor(this.vehicles.reduce((sum, v) => sum + v.speed, 0) / this.vehicles.length) : 0;
        document.getElementById('avgSpeed').textContent = avgSpeed + ' km/h';

        const queueLength = this.vehicles.filter(v => v.isWaiting).length;
        document.getElementById('queueLength').textContent = queueLength;

        const efficiency = this.statistics.totalVehicles > 0 ? 
            Math.floor((this.statistics.vehiclesPassed / this.statistics.totalVehicles) * 100) : 0;
        document.getElementById('efficiency').textContent = efficiency + '%';
    }
}

// Initialize the traffic simulation when the page loads
let trafficController;

document.addEventListener('DOMContentLoaded', function() {
    trafficController = new TrafficController();
    console.log('Traffic Simulation System Initialized!');
});