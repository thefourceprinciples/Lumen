import unittest
from research.veyra.engine import Node, Organism, environment, validate, simulate, seeds, signature, evaluate

class VeyraTests(unittest.TestCase):
    def test_environment(self):
        self.assertGreater(environment((0,0),0)["light"],environment((0,2),0)["light"])
        self.assertGreater(environment((0,2),2)["depth"],environment((0,2),0)["depth"])
    def test_seeds(self):
        for name, org in seeds().items():
            with self.subTest(name=name):
                self.assertEqual(validate(org),[])
                self.assertEqual(len(simulate(org,2)["phases"]),8)
    def test_disconnected(self):
        org=Organism((Node("a","anchor",(0,0)),Node("s","storage",(0,0))),())
        self.assertIn("unsupported component",validate(org))
        self.assertFalse(simulate(org)["valid"])
    def test_transport(self):
        org=Organism((Node("a","anchor",(0,0)),Node("m","membrane",(0,0)),Node("s","storage",(1,0))),
            (("a","m","support"),("a","s","support"),("m","s","transport")))
        self.assertIn("cross-cell transport requires adjacent filament",validate(org))
    def test_compatibility(self):
        org=Organism((Node("a","anchor",(0,0)),Node("s","storage",(0,0))),
            (("a","s","support"),("a","s","transport")))
        self.assertIn("incompatible transport endpoint",validate(org))
    def test_energy_accounting(self):
        org=seeds()["Sunweft"]
        previous=0
        for p in simulate(org,3)["phases"]:
            self.assertAlmostEqual(previous+p["energy_acquired"]-p["maintenance_paid"],p["energy_stored"])
            self.assertLessEqual(p["energy_stored"],20)
            previous=p["energy_stored"]
    def test_shared_capacity(self):
        from research.veyra.engine import _route
        graph={"a":{"b"},"b":{"a","c"},"c":{"b"}}
        edges={("a","b"):3.,("b","c"):10.}
        stores={"c":20.}
        self.assertEqual(_route("a",stores,graph,edges,2.),2.)
        self.assertEqual(_route("a",stores,graph,edges,2.),1.)
    def test_signature_renaming(self):
        org=seeds()["Sunweft"]
        rename={n.id:"new_"+n.id for n in org.nodes}
        other=Organism(tuple(Node(rename[n.id],n.kind,n.cell) for n in reversed(org.nodes)),
            tuple((rename[b],rename[a],k) for a,b,k in reversed(org.edges)))
        self.assertEqual(signature(org),signature(other))
        self.assertFalse(evaluate(other,[org])["novel"])
    def test_invalid_and_bounds(self):
        org=Organism((Node("a","anchor",(3,0)),),())
        self.assertFalse(evaluate(org)["valid"])
        with self.assertRaises(ValueError): simulate(seeds()["Sunweft"],0)
    def test_load_limit(self):
        nodes=(Node("a","anchor",(0,0)),)+tuple(Node(str(i),"storage",(0,0)) for i in range(5))
        org=Organism(nodes,tuple(("a",str(i),"support") for i in range(5)))
        self.assertIn("anchor load capacity exceeded",validate(org))
    def test_diversity(self):
        from research.veyra.engine import diversity
        org=seeds()["Sunweft"]
        self.assertEqual(diversity([org,org]),0.5)
        self.assertEqual(diversity([]),0.)
    def test_nutrients(self):
        p=simulate(seeds()["Siltbell"])["phases"]
        self.assertGreater(sum(x["nutrients_acquired"] for x in p),0)
        self.assertTrue(all(0<=x["nutrients_stored"]<=20 for x in p))
if __name__=="__main__":
    unittest.main()
