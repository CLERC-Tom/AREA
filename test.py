import re 
from collections import defaultdict

def get_genome_name(prot):
    match = re.match(r'(.*)_g?p[0-9]+$', prot)
    if match:
        return match.group(1)
    return prot.rsplit('_', 1)[0]


def parse_megaclusters(filename):
    clusters = []
    with open(filename) as f:
        for line in f:
            clusters.append(line.strip().split())
    return clusters

def parse_sousfamille_gbf(fichier_gbf):
    genome_to_sousfam = {}
    with open(fichier_gbf) as f:
        content = f.read()
    for bloc in content.split('LOCUS')[1:]:
        lignes = bloc.splitlines()
        if not lignes:
            continue
        genome = lignes[0].strip().split()[0]
        sousfam = None
        for l in lignes:
            m = re.search(r'FAMILY\s+(,[^;]+);\s/(\S+)', l)
            if m:
                sousfam = m.group(2)
                break
        if sousfam:
            genome_to_sousfam[genome] = sousfam
    return genome_to_sousfam

def fluidite_couple(megaclusts, gi, gj):
    Ui = Uj = Mi = Mj = 0
    for clust in megaclusts:
        n_gi = sum( 1 for prot in clust if get_genome_name(prot) == gi )
        n_gj = sum( 1 for prot in clust if get_genome_name(prot) == gj )
        Mi += n_gi
        Mj += n_gj
        if n_gi > 0 and n_gj == 0:
            Ui += n_gi
        elif n_gi > 0 and n_gj > 0 and n_gi > n_gj:
            Ui += n_gi - n_gj
        if n_gj > 0 and n_gi == 0:
            Uj += n_gj
        elif n_gj > 0 and n_gi > 0 and n_gj > n_gi:
            Uj += n_gj - n_gi
    denom = Mi + Mj
    fluidite = ((Ui + Uj) / denom) if denom > 0 else 0
    return fluidite

def fluidite_moyenne(megaclust, genomes):
    fluidites =  []
    for i in range(len(genomes)):
        for j in range(i + 1, len(genomes)):
            f = fluidite_couple(megaclust, genomes[i], genomes[j])
            fluidites.append(f)
    return sum(fluidites) / len(fluidites) if fluidites else 0

megaclust_file = 'megaclusters_toutesProt.out'
megaclust = parse_megaclusters(megaclust_file)
all_genomes = sorted(set(get_genome_name(p) for c in megaclust for p in c))

def get_genome_prefix(genome):
    if genome.startswith('Microviridae_AG'):
        return 'Microviridae_AG'
    elif genome.startswith('AFL'):
        return 'AFL'
    elif genome.startswith('CIV'):
        return 'CIV'
    elif genome.startswith('CWV'):
        return 'CWV'
    elif genome.startswith('St-'):
        return 'St'
    elif genome.startswith('VV'):
        return 'VV'
    elif genome.startswith('N'):
        return 'N'
    else:
        # Extraire le préfixe avant les chiffres
        match = re.match(r'([A-Za-z_-]+)', genome)
        if match:
            return match.group(1)
        return genome

sf2genomes = defaultdict(list)
for genome in all_genomes:
    prefix = get_genome_prefix(genome)
    sf2genomes[prefix].append(genome)

print(f"Nombre de megaclusters: {len(megaclust)}")
print(f"Nombre de génomes: {len(all_genomes)}")
print(f"Nombre de sous-familles: {len(sf2genomes)}")
print(f"\nSous-familles trouvées: {sorted(sf2genomes.keys())}")

# Test avec quelques paires de génomes
print("\n=== Test de fluidité pour quelques paires de génomes ===")
for i in range(min(5, len(all_genomes))):
    for j in range(i + 1, min(i + 3, len(all_genomes))):
        if j < len(all_genomes):
            fluidite = fluidite_couple(megaclust, all_genomes[i], all_genomes[j])
            print(f"Fluidité({all_genomes[i]}, {all_genomes[j]}): {fluidite:.4f}")

# Calcul de la fluidité moyenne globale
print("\n=== Fluidité moyenne globale ===")
fluidite_moy = fluidite_moyenne(megaclust, all_genomes)
print(f"Fluidité moyenne sur tous les génomes: {fluidite_moy:.4f}")

# Calcul de la fluidité moyenne par sous-famille
print("\n=== Fluidité moyenne par sous-famille ===")
for sf in sorted(sf2genomes.keys()):
    genlist = sf2genomes[sf]
    if len(genlist) > 1:
        moy = fluidite_moyenne(megaclust, genlist)
        print(f"Sous-famille {sf:20s} : fluidité moyenne = {moy:.4f} (n={len(genlist)} génomes)")
    else:
        print(f"Sous-famille {sf:20s} : pas assez de génomes (n={len(genlist)})")